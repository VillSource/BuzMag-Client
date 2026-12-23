import * as React from "react"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
} from "@/lib/workflows/workflow-types"

export interface StudioHistorySnapshot {
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
}

const MAX_HISTORY_STEPS = 35

function stripEdgeCallbacks(edge: ElsaCanvasEdge): ElsaCanvasEdge {
  if (!edge.data) return edge
  const { onDeleteEdge: _ignored, ...restData } = edge.data
  return { ...edge, data: restData }
}

function stripNodeCallbacks(node: ElsaCanvasNode): ElsaCanvasNode {
  const { sequenceMeta, stateMeta, ...restData } = node.data
  const cleanSeq = sequenceMeta
    ? { stepIndex: sequenceMeta.stepIndex, totalSteps: sequenceMeta.totalSteps }
    : undefined
  const cleanState = stateMeta
    ? {
        isInitial: stateMeta.isInitial,
        isFinal: stateMeta.isFinal,
        outboundCount: stateMeta.outboundCount,
      }
    : undefined
  return {
    ...node,
    data: {
      ...restData,
      ...(cleanSeq ? { sequenceMeta: cleanSeq } : {}),
      ...(cleanState ? { stateMeta: cleanState } : {}),
    },
  }
}

function cloneSnapshot(snapshot: StudioHistorySnapshot): StudioHistorySnapshot {
  return {
    nodes: structuredClone(snapshot.nodes.map(stripNodeCallbacks)),
    edges: structuredClone(snapshot.edges.map(stripEdgeCallbacks)),
  }
}

export function useWorkflowStudioHistory() {
  const [past, setPast] = React.useState<StudioHistorySnapshot[]>([])
  const [future, setFuture] = React.useState<StudioHistorySnapshot[]>([])
  const [isDirty, setIsDirty] = React.useState(false)
  const [changeTick, setChangeTick] = React.useState(0)
  const changeTickRef = React.useRef(0)

  const bumpTick = React.useCallback(() => {
    changeTickRef.current += 1
    setChangeTick(changeTickRef.current)
  }, [])

  const recordSnapshot = React.useCallback(
    (snapshot: StudioHistorySnapshot) => {
      setPast((prev) => [
        ...prev.slice(Math.max(0, prev.length - MAX_HISTORY_STEPS + 1)),
        cloneSnapshot(snapshot),
      ])
      setFuture([])
      setIsDirty(true)
      bumpTick()
    },
    [bumpTick]
  )

  const markDirty = React.useCallback(() => {
    setIsDirty(true)
    bumpTick()
  }, [bumpTick])

  const markSaved = React.useCallback((savedTick: number) => {
    if (changeTickRef.current === savedTick) {
      setIsDirty(false)
    }
  }, [])

  const resetClean = React.useCallback(() => {
    setPast([])
    setFuture([])
    setIsDirty(false)
  }, [])

  const clearStacks = React.useCallback(() => {
    setPast([])
    setFuture([])
  }, [])

  const undo = React.useCallback(
    (
      current: StudioHistorySnapshot,
      apply: (next: StudioHistorySnapshot) => void
    ) => {
      setPast((prev) => {
        const previous = prev[prev.length - 1]
        if (!previous) return prev
        setFuture((f) => [cloneSnapshot(current), ...f])
        apply(cloneSnapshot(previous))
        setIsDirty(true)
        bumpTick()
        return prev.slice(0, -1)
      })
    },
    [bumpTick]
  )

  const redo = React.useCallback(
    (
      current: StudioHistorySnapshot,
      apply: (next: StudioHistorySnapshot) => void
    ) => {
      setFuture((prev) => {
        const [nextSnap, ...rest] = prev
        if (!nextSnap) return prev
        setPast((p) => [...p, cloneSnapshot(current)])
        apply(cloneSnapshot(nextSnap))
        setIsDirty(true)
        bumpTick()
        return rest
      })
    },
    [bumpTick]
  )

  return {
    canUndo: past.length > 0,
    canRedo: future.length > 0,
    isDirty,
    changeTick,
    changeTickRef,
    recordSnapshot,
    markDirty,
    markSaved,
    resetClean,
    clearStacks,
    undo,
    redo,
  }
}
