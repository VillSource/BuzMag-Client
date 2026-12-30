import * as React from "react"
import {
  useNodesInitialized,
  useReactFlow,
  useUpdateNodeInternals,
  type Viewport,
} from "@xyflow/react"
import type { ElsaCanvasEdge, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

const DEFAULT_EMPTY_VIEWPORT: Viewport = { x: 0, y: 0, zoom: 1 }

const FIT_VIEW_OPTIONS = {
  padding: { top: "72px", right: "56px", bottom: "56px", left: "56px" },
  maxZoom: 1.1,
} as const

type FlowInstance = ReturnType<typeof useReactFlow<ElsaCanvasNode, ElsaCanvasEdge>>

interface LayoutSyncOptions {
  canvasKey: string
  syncKey: string
  nodeIdsKey: string
  skipInitialFit?: boolean
  viewportMemoryRef: React.RefObject<Map<string, Viewport>>
  onViewportChange?: (viewport: Viewport) => void
}

function areNodesMeasured(reactFlow: FlowInstance, ids: string[]): boolean {
  return (
    ids.length > 0 &&
    ids.every((id) => {
      const node = reactFlow.getNode(id)
      return Boolean(node?.measured?.width && node?.measured?.height)
    })
  )
}

function runCanvasFitView(options: {
  reactFlow: FlowInstance
  canvasKey: string
  duration: number
  viewportMemoryRef: React.RefObject<Map<string, Viewport>>
  onViewportChange?: (viewport: Viewport) => void
}) {
  const { reactFlow, canvasKey, duration, viewportMemoryRef, onViewportChange } = options
  void reactFlow.fitView({ ...FIT_VIEW_OPTIONS, duration }).then(() => {
    const vp = reactFlow.getViewport()
    viewportMemoryRef.current.set(canvasKey, vp)
    onViewportChange?.(vp)
  })
}

function useCanvasSwitchSync(
  options: LayoutSyncOptions,
  reactFlow: FlowInstance,
  updateNodeInternals: (ids: string[]) => void,
  refs: {
    prevCanvasKeyRef: React.RefObject<string | null>
    pendingFitKeyRef: React.RefObject<string | null>
    prevSyncKeyRef: React.RefObject<string>
  }
) {
  const { canvasKey, syncKey, nodeIdsKey, skipInitialFit, viewportMemoryRef, onViewportChange } =
    options
  const { prevCanvasKeyRef, pendingFitKeyRef, prevSyncKeyRef } = refs

  React.useEffect(() => {
    if (prevCanvasKeyRef.current === canvasKey) return
    if (prevCanvasKeyRef.current !== null) {
      viewportMemoryRef.current.set(prevCanvasKeyRef.current, reactFlow.getViewport())
    }
    prevCanvasKeyRef.current = canvasKey
    prevSyncKeyRef.current = syncKey
    const remembered = viewportMemoryRef.current.get(canvasKey)
    if (remembered) {
      pendingFitKeyRef.current = null
      void reactFlow.setViewport(remembered, { duration: 0 })
      onViewportChange?.(remembered)
      const ids = nodeIdsKey ? nodeIdsKey.split("\0") : []
      const rafId = window.requestAnimationFrame(() => {
        if (ids.length > 0) updateNodeInternals(ids)
      })
      return () => window.cancelAnimationFrame(rafId)
    }
    if (skipInitialFit) {
      pendingFitKeyRef.current = null
      return
    }
    if (!nodeIdsKey) {
      pendingFitKeyRef.current = null
      void reactFlow.setViewport(DEFAULT_EMPTY_VIEWPORT, { duration: 0 })
      onViewportChange?.(DEFAULT_EMPTY_VIEWPORT)
      return
    }
    pendingFitKeyRef.current = canvasKey
  }, [
    canvasKey,
    nodeIdsKey,
    onViewportChange,
    pendingFitKeyRef,
    prevCanvasKeyRef,
    prevSyncKeyRef,
    reactFlow,
    skipInitialFit,
    syncKey,
    updateNodeInternals,
    viewportMemoryRef,
  ])
}

function usePendingFitSync(
  options: LayoutSyncOptions,
  reactFlow: FlowInstance,
  updateNodeInternals: (ids: string[]) => void,
  pendingFitKeyRef: React.RefObject<string | null>
) {
  const { canvasKey, nodeIdsKey, viewportMemoryRef, onViewportChange } = options
  const nodesInitialized = useNodesInitialized()

  React.useEffect(() => {
    if (pendingFitKeyRef.current !== canvasKey || !nodeIdsKey || !nodesInitialized) return
    const ids = nodeIdsKey.split("\0")
    const rafId = window.requestAnimationFrame(() => {
      if (!areNodesMeasured(reactFlow, ids)) return
      pendingFitKeyRef.current = null
      updateNodeInternals(ids)
      runCanvasFitView({ reactFlow, canvasKey, duration: 0, viewportMemoryRef, onViewportChange })
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [
    canvasKey,
    nodeIdsKey,
    nodesInitialized,
    onViewportChange,
    pendingFitKeyRef,
    reactFlow,
    updateNodeInternals,
    viewportMemoryRef,
  ])
}

function useLayoutRefitSync(
  options: LayoutSyncOptions,
  reactFlow: FlowInstance,
  updateNodeInternals: (ids: string[]) => void,
  prevSyncKeyRef: React.RefObject<string>
) {
  const { canvasKey, syncKey, nodeIdsKey, viewportMemoryRef, onViewportChange } = options

  React.useEffect(() => {
    if (prevSyncKeyRef.current === syncKey) return
    prevSyncKeyRef.current = syncKey
    if (!nodeIdsKey) return
    const ids = nodeIdsKey.split("\0")
    let timerId: number | null = null
    const rafId = window.requestAnimationFrame(() => {
      updateNodeInternals(ids)
      timerId = window.setTimeout(() => {
        runCanvasFitView({
          reactFlow,
          canvasKey,
          duration: 220,
          viewportMemoryRef,
          onViewportChange,
        })
      }, 60)
    })
    return () => {
      window.cancelAnimationFrame(rafId)
      if (timerId !== null) window.clearTimeout(timerId)
    }
  }, [
    canvasKey,
    nodeIdsKey,
    onViewportChange,
    prevSyncKeyRef,
    reactFlow,
    syncKey,
    updateNodeInternals,
    viewportMemoryRef,
  ])
}

export function LayoutInternalsSync(props: LayoutSyncOptions) {
  const reactFlow = useReactFlow<ElsaCanvasNode, ElsaCanvasEdge>()
  const updateNodeInternals = useUpdateNodeInternals()
  const prevCanvasKeyRef = React.useRef<string | null>(null)
  const pendingFitKeyRef = React.useRef<string | null>(null)
  const prevSyncKeyRef = React.useRef(props.syncKey)

  useCanvasSwitchSync(props, reactFlow, updateNodeInternals, {
    prevCanvasKeyRef,
    pendingFitKeyRef,
    prevSyncKeyRef,
  })
  usePendingFitSync(props, reactFlow, updateNodeInternals, pendingFitKeyRef)
  useLayoutRefitSync(props, reactFlow, updateNodeInternals, prevSyncKeyRef)

  return null
}
