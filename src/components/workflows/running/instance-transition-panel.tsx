import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { ArrowRightIcon, XIcon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { InspectStatusPill } from "@/components/workflows/canvas/elsa-inspect-node-parts"
import { TransitionSlotCard } from "@/components/workflows/running/instance-transition-slot-card"
import { formatTransitionLabel } from "@/lib/workflows/elsa-multi-kind"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type {
  ActivityExecutionOverlay,
  ElsaActivityJson,
  ElsaCanvasEdge,
  InspectEdgeStatus,
  InspectExecutionStatus,
} from "@/lib/workflows/workflow-types"

const EDGE_STATUS_TO_EXEC: Record<InspectEdgeStatus, InspectExecutionStatus> = {
  taken: "completed",
  waiting: "waiting",
  running: "running",
  faulted: "faulted",
  unreached: "unreached",
}

function resolveEdgeInspectStatus(edge: ElsaCanvasEdge): InspectExecutionStatus {
  const status = edge.data?.inspectMeta?.status
  if (status) return EDGE_STATUS_TO_EXEC[status]
  if (edge.data?.isActiveRunningPath) return "running"
  return edge.data?.isExecutedPath ? "completed" : "unreached"
}

function lookupOverlay(
  executionMap: Map<string, ActivityExecutionOverlay>,
  activity?: ElsaActivityJson | null
): ActivityExecutionOverlay | undefined {
  if (!activity) return undefined
  return (
    executionMap.get(activity.id) ??
    (activity.nodeId ? executionMap.get(activity.nodeId) : undefined)
  )
}

function TransitionPanelHeader(
  props: Readonly<{
    friendlyName: string
    inspectStatus: InspectExecutionStatus
    from: string
    to: string
    firedCount: number
    onClose?: () => void
  }>
) {
  const { t: workflowT } = useWorkflowTranslation()
  const { friendlyName, inspectStatus, from, to, firedCount, onClose } = props
  return (
    <div className="flex flex-col gap-1 border-b px-3.5 py-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-semibold">{friendlyName}</span>
          <InspectStatusPill status={inspectStatus} compact />
        </div>
        {onClose && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={workflowT("workflows.text.close_details", { defaultValue: "Close details" })}
            onClick={onClose}
          >
            <XIcon className="size-3.5" />
          </Button>
        )}
      </div>
      <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground">
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="truncate font-medium text-foreground">{from}</span>
          <ArrowRightIcon className="size-3 shrink-0" />
          <span className="truncate font-medium text-foreground">{to}</span>
        </div>
        {firedCount > 0 && (
          <span className="shrink-0 font-mono text-[10px]">
            {workflowT("workflows.text.fired", { defaultValue: "Fired" })} {firedCount}×
          </span>
        )}
      </div>
    </div>
  )
}

export function InstanceTransitionPanel({
  instanceId,
  edge,
  executionMap,
  onOpenSubflow,
  onClose,
}: Readonly<{
  instanceId: string
  edge: ElsaCanvasEdge
  executionMap: Map<string, ActivityExecutionOverlay>
  onOpenSubflow?: (segment: SubflowPathSegment) => void
  onClose?: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const transition = edge.data?.transition
  if (!transition) return null
  const hasAnySlot = Boolean(transition.trigger || transition.action)

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <TransitionPanelHeader
        friendlyName={formatTransitionLabel(transition)}
        inspectStatus={resolveEdgeInspectStatus(edge)}
        from={transition.from}
        to={transition.to}
        firedCount={edge.data?.inspectMeta?.firedCount ?? 0}
        onClose={onClose}
      />

      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-3 p-3.5">
          {transition.trigger && (
            <TransitionSlotCard
              instanceId={instanceId}
              edgeId={edge.id}
              slotKey="trigger"
              title={workflowT("workflows.text.trigger", { defaultValue: "Trigger" })}
              activity={transition.trigger}
              overlay={lookupOverlay(executionMap, transition.trigger)}
              onOpenSubflow={onOpenSubflow}
            />
          )}
          {transition.action && (
            <TransitionSlotCard
              instanceId={instanceId}
              edgeId={edge.id}
              slotKey="action"
              title={workflowT("workflows.text.action", { defaultValue: "Action" })}
              activity={transition.action}
              overlay={lookupOverlay(executionMap, transition.action)}
              onOpenSubflow={onOpenSubflow}
            />
          )}
          {!hasAnySlot && (
            <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
              {workflowT(
                "workflows.text.automatic_transition_executes_immediately_without_waiting_for_a_trigge",
                {
                  defaultValue:
                    "Automatic transition — executes immediately without waiting for a trigger.",
                }
              )}
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
