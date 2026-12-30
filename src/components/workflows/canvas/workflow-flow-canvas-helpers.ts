import * as React from "react"
import i18n from "@/lib/i18n"
import { useReactFlow } from "@xyflow/react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaWorkflowKind,
  WorkflowLayoutDirection,
} from "@/lib/workflows/workflow-types"

export { LayoutInternalsSync } from "@/components/workflows/canvas/workflow-canvas-layout-sync"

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

export function wrapLayoutTrigger(
  handler: ((direction: WorkflowLayoutDirection) => void | Promise<void>) | undefined,
  onTrigger: () => void
): ((direction: WorkflowLayoutDirection) => void) | undefined {
  if (!handler) return undefined
  return (direction) => {
    void Promise.resolve(handler(direction)).then(onTrigger)
  }
}
