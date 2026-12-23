import * as React from "react"
import { useReactFlow, useUpdateNodeInternals } from "@xyflow/react"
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

export const EMPTY_COPY_BY_KIND: Record<
  ElsaWorkflowKind,
  { title: string; description: string }
> = {
  flowchart: {
    title: "Empty workflow canvas",
    description:
      "Drag an activity from the toolbox or tap + Activity to start building.",
  },
  sequence: {
    title: "Empty sequence pipeline",
    description:
      "Add activities from the toolbox to build an ordered step-by-step sequence.",
  },
  statemachine: {
    title: "Empty state machine",
    description:
      "Add a state from the toolbox or drag + Add State onto the canvas to begin.",
  },
}

function centerOnNode(
  reactFlow: ReturnType<typeof useReactFlow<ElsaCanvasNode, ElsaCanvasEdge>>,
  target: ElsaCanvasNode
) {
  const width = target.measured?.width ?? 256
  const height = target.measured?.height ?? 96
  void reactFlow.setCenter(
    target.position.x + width / 2,
    target.position.y + height / 2,
    { zoom: 1, duration: 320 }
  )
}

export function useCanvasInteractions(options: {
  nodes: ElsaCanvasNode[]
  focusNodeId?: string | null
  focusKey?: number
  readOnly: boolean
  descriptorMap?: Map<string, ActivityDescriptor>
  onDropActivity?: (
    descriptor: ActivityDescriptor,
    position: { x: number; y: number }
  ) => void
  onDropState?: (position: { x: number; y: number }) => void
}) {
  const {
    nodes,
    focusNodeId,
    focusKey,
    readOnly,
    descriptorMap,
    onDropActivity,
    onDropState,
  } = options
  const reactFlow = useReactFlow<ElsaCanvasNode, ElsaCanvasEdge>()
  const hasTargetNode = Boolean(
    focusNodeId && nodes.some((n) => n.id === focusNodeId)
  )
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
      const descriptor = descriptorMap.get(
        event.dataTransfer.getData(ELSA_ACTIVITY_DRAG_MIME)
      )
      if (descriptor) onDropActivity(descriptor, pos)
    },
    [descriptorMap, onDropActivity, onDropState, reactFlow, readOnly]
  )

  const fitView = React.useCallback(() => {
    void reactFlow.fitView({ ...FIT_VIEW_OPTIONS, duration: 260 })
  }, [reactFlow])

  return { handleDragOver, handleDrop, fitView }
}

export function LayoutInternalsSync({
  syncKey,
  nodeIdsKey,
  skipInitialFit,
  fitView,
}: {
  syncKey: string
  nodeIdsKey: string
  skipInitialFit?: boolean
  fitView: () => void
}) {
  const updateNodeInternals = useUpdateNodeInternals()
  const prevSyncKeyRef = React.useRef(syncKey)
  const hadNodesRef = React.useRef(Boolean(nodeIdsKey))

  React.useEffect(() => {
    const hasNodes = Boolean(nodeIdsKey)
    const syncChanged = prevSyncKeyRef.current !== syncKey
    const nodesHydrated = !hadNodesRef.current && hasNodes
    prevSyncKeyRef.current = syncKey
    hadNodesRef.current = hasNodes
    if (!syncChanged && !nodesHydrated) return
    const ids = nodeIdsKey ? nodeIdsKey.split("\0") : []
    const rafId = window.requestAnimationFrame(() => {
      if (ids.length > 0) updateNodeInternals(ids)
      if (nodesHydrated && skipInitialFit) return
      window.setTimeout(fitView, 60)
    })
    return () => window.cancelAnimationFrame(rafId)
  }, [fitView, nodeIdsKey, skipInitialFit, syncKey, updateNodeInternals])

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
