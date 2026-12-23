import * as React from "react"
import type { useWorkflowStudioHistory } from "@/hooks/use-workflow-studio-history"
import {
  buildSequenceChainEdges,
  layoutSequenceNodes,
  moveArrayItem,
  reorderSequenceNodesByPosition,
} from "@/lib/workflows/elsa-multi-kind"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaWorkflowKind,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export interface SequenceActionsParams {
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  layoutDirection: WorkflowLayoutDirection
  history: ReturnType<typeof useWorkflowStudioHistory>
  setNodes: React.Dispatch<React.SetStateAction<ElsaCanvasNode[]>>
  setEdges: React.Dispatch<React.SetStateAction<ElsaCanvasEdge[]>>
}

export function useWorkflowStudioSequenceActions(p: SequenceActionsParams) {
  const [insertAfterNodeId, setInsertAfterNodeId] = React.useState<string | null>(null)

  const commitSequenceNodes = React.useCallback(
    (ordered: ElsaCanvasNode[], direction: WorkflowLayoutDirection = p.layoutDirection) => {
      const laidOut = layoutSequenceNodes(ordered, direction)
      p.setNodes(laidOut)
      p.setEdges(buildSequenceChainEdges(laidOut))
    },
    [p]
  )

  const moveSequenceStep = React.useCallback(
    (nodeId: string, direction: "up" | "down") => {
      const idx = p.nodes.findIndex((n) => n.id === nodeId)
      if (idx < 0) return
      const next = moveArrayItem(p.nodes, idx, direction)
      if (next === p.nodes) return
      p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
      commitSequenceNodes(next)
    },
    [commitSequenceNodes, p]
  )

  const handleSequenceDragStop = React.useCallback(() => {
    const { reordered, changed } = reorderSequenceNodesByPosition(
      p.nodes,
      p.layoutDirection
    )
    if (changed) p.history.recordSnapshot({ nodes: p.nodes, edges: p.edges })
    else p.history.markDirty()
    commitSequenceNodes(reordered)
  }, [commitSequenceNodes, p])

  return {
    insertAfterNodeId,
    setInsertAfterNodeId,
    commitSequenceNodes,
    moveSequenceStep,
    handleSequenceDragStop,
  }
}

export function useDecoratedStudioNodes(options: {
  nodes: ElsaCanvasNode[]
  edges: ElsaCanvasEdge[]
  activeKind: ElsaWorkflowKind
  onMoveStep: (nodeId: string, direction: "up" | "down") => void
  onInsertAfter: (nodeId: string) => void
  onCloneNode: (nodeId: string) => void
  onDeleteNode: (nodeId: string) => void
  onSetInitial: (stateId: string) => void
  onAddTransitionFrom: (stateId: string) => void
}): ElsaCanvasNode[] {
  const {
    nodes,
    edges,
    activeKind,
    onMoveStep,
    onInsertAfter,
    onCloneNode,
    onDeleteNode,
    onSetInitial,
    onAddTransitionFrom,
  } = options

  return React.useMemo(() => {
    if (activeKind === "sequence") {
      return nodes.map((node, stepIndex) => ({
        ...node,
        data: {
          ...node.data,
          sequenceMeta: {
            stepIndex,
            totalSteps: nodes.length,
            onMoveStep,
            onInsertAfter,
            onCloneNode,
            onDeleteNode,
          },
        },
      }))
    }
    if (activeKind === "statemachine") {
      const nodeIds = new Set(nodes.map((n) => n.id))
      const outboundMap = new Map<string, number>()
      for (const edge of edges) {
        if (nodeIds.has(edge.source) && nodeIds.has(edge.target)) {
          outboundMap.set(edge.source, (outboundMap.get(edge.source) ?? 0) + 1)
        }
      }
      return nodes.map((node) => {
        const outboundCount = outboundMap.get(node.id) ?? 0
        const isInitial = Boolean(node.data.stateMeta?.isInitial)
        return {
          ...node,
          data: {
            ...node.data,
            stateMeta: {
              isInitial,
              isFinal: outboundCount === 0,
              outboundCount,
              onSetInitial,
              onAddTransitionFrom,
              onCloneState: onCloneNode,
              onDeleteState: onDeleteNode,
            },
          },
        }
      })
    }
    return nodes
  }, [
    activeKind,
    edges,
    nodes,
    onAddTransitionFrom,
    onCloneNode,
    onDeleteNode,
    onInsertAfter,
    onMoveStep,
    onSetInitial,
  ])
}
