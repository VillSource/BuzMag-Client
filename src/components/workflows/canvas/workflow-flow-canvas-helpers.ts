import * as React from "react"
import i18n from "@/lib/i18n"
import {
  useNodesInitialized,
  useReactFlow,
  useUpdateNodeInternals,
  type Viewport,
} from "@xyflow/react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaWorkflowKind,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export const ELSA_ACTIVITY_DRAG_MIME = "application/x-elsa-activity-type"
export const ELSA_STATE_DRAG_MIME = "application/x-elsa-state-node"

export const FIT_VIEW_OPTIONS = {
  padding: { top: "72px", right: "56px", bottom: "56px", left: "56px" },
  maxZoom: 1.1,
} as const

export const EMPTY_COPY_BY_KIND: Record<ElsaWorkflowKind, { title: string; description: string }> =
  {
    flowchart: {
      get title() {
        return i18n.t("workflowsUi.canvas.empty.flowchartTitle")
      },
      get description() {
        return i18n.t("workflowsUi.canvas.empty.flowchartDescription")
      },
    },
    sequence: {
      get title() {
        return i18n.t("workflowsUi.canvas.empty.sequenceTitle")
      },
      get description() {
        return i18n.t("workflowsUi.canvas.empty.sequenceDescription")
      },
    },
    statemachine: {
      get title() {
        return i18n.t("workflowsUi.canvas.empty.stateMachineTitle")
      },
      get description() {
        return i18n.t("workflowsUi.canvas.empty.stateMachineDescription")
      },
    },
  }

export function getEmptyCopyByKind(kind: ElsaWorkflowKind): { title: string; description: string } {
  return {
    title: EMPTY_COPY_BY_KIND[kind].title,
    description: EMPTY_COPY_BY_KIND[kind].description,
  }
}

function centerOnNode(
  reactFlow: ReturnType<typeof useReactFlow<ElsaCanvasNode, ElsaCanvasEdge>>,
  target: ElsaCanvasNode
) {
  const width = target.measured?.width ?? 256
  const height = target.measured?.height ?? 96
  void reactFlow.setCenter(target.position.x + width / 2, target.position.y + height / 2, {
    zoom: 1,
    duration: 320,
  })
}

export function useCanvasInteractions(options: {
  nodes: ElsaCanvasNode[]
  focusNodeId?: string | null
  focusKey?: number
  readOnly: boolean
  descriptorMap?: Map<string, ActivityDescriptor>
  onDropActivity?: (descriptor: ActivityDescriptor, position: { x: number; y: number }) => void
  onDropState?: (position: { x: number; y: number }) => void
}) {
  const { nodes, focusNodeId, focusKey, readOnly, descriptorMap, onDropActivity, onDropState } =
    options
  const reactFlow = useReactFlow<ElsaCanvasNode, ElsaCanvasEdge>()
  const hasTargetNode = Boolean(focusNodeId && nodes.some((n) => n.id === focusNodeId))
  const focusSignature = focusNodeId && hasTargetNode ? `${focusNodeId}:${focusKey ?? 0}` : ""

  React.useEffect(() => {
    if (!focusSignature) return
    const targetId = focusSignature.slice(0, focusSignature.lastIndexOf(":"))
    const timer = window.setTimeout(() => {
      const target = reactFlow.getNode(targetId)
      if (target) centerOnNode(reactFlow, target)
    }, 80)
    return () => window.clearTimeout(timer)
  }, [focusSignature, reactFlow])

  const handleDragOver = React.useCallback((event: React.DragEvent) => {
    event.preventDefault()
    event.dataTransfer.dropEffect = "move"
  }, [])

  const handleDrop = React.useCallback(
    (event: React.DragEvent) => {
      event.preventDefault()
      if (readOnly) return
      const pos = reactFlow.screenToFlowPosition({ x: event.clientX, y: event.clientY })
      if (event.dataTransfer.getData(ELSA_STATE_DRAG_MIME) && onDropState) {
        onDropState(pos)
        return
      }
      if (!onDropActivity || !descriptorMap) return
      const descriptor = descriptorMap.get(event.dataTransfer.getData(ELSA_ACTIVITY_DRAG_MIME))
      if (descriptor) onDropActivity(descriptor, pos)
    },
    [descriptorMap, onDropActivity, onDropState, reactFlow, readOnly]
  )

  const fitView = React.useCallback(() => {
    void reactFlow.fitView({ ...FIT_VIEW_OPTIONS, duration: 260 })
  }, [reactFlow])

  return { handleDragOver, handleDrop, fitView }
}

const DEFAULT_EMPTY_VIEWPORT: Viewport = { x: 0, y: 0, zoom: 1 }

function areNodesMeasured(
  reactFlow: ReturnType<typeof useReactFlow<ElsaCanvasNode, ElsaCanvasEdge>>,
  ids: string[]
): boolean {
  return (
    ids.length > 0 &&
    ids.every((id) => {
      const node = reactFlow.getNode(id)
      return Boolean(node?.measured?.width && node?.measured?.height)
    })
  )
}

function runCanvasFitView(options: {
  reactFlow: ReturnType<typeof useReactFlow<ElsaCanvasNode, ElsaCanvasEdge>>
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

export function LayoutInternalsSync(props: {
  canvasKey: string
  syncKey: string
  nodeIdsKey: string
  skipInitialFit?: boolean
  viewportMemoryRef: React.RefObject<Map<string, Viewport>>
  onViewportChange?: (viewport: Viewport) => void
}) {
  const { canvasKey, syncKey, nodeIdsKey, skipInitialFit, viewportMemoryRef, onViewportChange } =
    props
  const reactFlow = useReactFlow<ElsaCanvasNode, ElsaCanvasEdge>()
  const nodesInitialized = useNodesInitialized()
  const updateNodeInternals = useUpdateNodeInternals()
  const prevCanvasKeyRef = React.useRef<string | null>(null)
  const pendingFitKeyRef = React.useRef<string | null>(null)
  const prevSyncKeyRef = React.useRef(syncKey)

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
    reactFlow,
    skipInitialFit,
    syncKey,
    updateNodeInternals,
    viewportMemoryRef,
  ])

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
    reactFlow,
    updateNodeInternals,
    viewportMemoryRef,
  ])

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
    reactFlow,
    syncKey,
    updateNodeInternals,
    viewportMemoryRef,
  ])

  return null
}

export function wrapLayoutTrigger(
  handler: ((direction: WorkflowLayoutDirection) => void | Promise<void>) | undefined,
  onTrigger: () => void
): ((direction: WorkflowLayoutDirection) => void) | undefined {
  if (!handler) return undefined
  return (direction) => {
    void Promise.resolve(handler(direction)).then(onTrigger)
  }
}
