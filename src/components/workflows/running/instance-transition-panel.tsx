import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import {
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  LayersIcon,
  XIcon,
  ZapIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { InspectStatusPill } from "@/components/workflows/canvas/elsa-inspect-node-parts"
import { SlotTelemetrySection } from "@/components/workflows/running/instance-transition-telemetry"
import { ActivityStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import { shortActivityTypeName } from "@/lib/workflows/elsa-flowchart-helpers"
import { formatDurationMs } from "@/lib/workflows/elsa-instance-parsers"
import { formatTransitionLabel } from "@/lib/workflows/elsa-multi-kind"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type {
  ActivityExecutionOverlay,
  ElsaActivityJson,
  ElsaCanvasEdge,
  InspectEdgeStatus,
  InspectExecutionStatus,
} from "@/lib/workflows/workflow-types"

const CONTAINER_TYPES = new Set(["Elsa.Flowchart", "Elsa.Sequence", "Elsa.StateMachine"])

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

function SlotCardHeader({
  slotKey,
  title,
  activity,
  overlay,
}: Readonly<{
  slotKey: "trigger" | "action"
  title: string
  activity: ElsaActivityJson
  overlay?: ActivityExecutionOverlay
}>) {
  const isContainer = CONTAINER_TYPES.has(activity.type)
  const displayName = activity.name?.trim() || shortActivityTypeName(activity.type)
  const kindLabel = activity.type === "Elsa.Sequence" ? "Sequence" : "Flowchart"

  return (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {slotKey === "trigger" && <ZapIcon className="size-3.5 shrink-0 text-emerald-500" />}
          <span className="text-[11px] font-semibold text-muted-foreground">{title}</span>
          {isContainer && (
            <Badge variant="secondary" className="h-4 px-1 font-mono text-[9px]">
              {kindLabel}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs font-semibold">{displayName}</p>
      </div>
      {overlay && (
        <div className="shrink-0">
          <ActivityStatusBadge status={overlay.status} />
        </div>
      )}
    </div>
  )
}

function SlotRunSummaryLine({ overlay }: Readonly<{ overlay?: ActivityExecutionOverlay }>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (!overlay) return null
  const completed = overlay.completedCount ?? 0
  const canceled = overlay.canceledCount ?? 0
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 text-[10px] text-muted-foreground">
      <span>
        {workflowT("workflows.text.completed", { defaultValue: "Completed" })} {completed}
        {canceled > 0 ? ` · Canceled ${canceled}` : ""}
      </span>
      {overlay.durationMs !== null && overlay.durationMs !== undefined && (
        <span className="font-mono">{formatDurationMs(overlay.durationMs)}</span>
      )}
    </div>
  )
}

function TransitionSlotCard(
  props: Readonly<{
    instanceId: string
    edgeId: string
    slotKey: "trigger" | "action"
    title: string
    activity: ElsaActivityJson
    overlay?: ActivityExecutionOverlay
    onOpenSubflow?: (segment: SubflowPathSegment) => void
  }>
) {
  const { t: workflowT } = useWorkflowTranslation()
  const { instanceId, edgeId, slotKey, title, activity, overlay, onOpenSubflow } = props
  const [expanded, setExpanded] = React.useState(false)
  const displayName = activity.name?.trim() || shortActivityTypeName(activity.type)
  const canOpenSubflow = CONTAINER_TYPES.has(activity.type) && Boolean(onOpenSubflow)

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-muted/20 p-3">
      <SlotCardHeader slotKey={slotKey} title={title} activity={activity} overlay={overlay} />
      <SlotRunSummaryLine overlay={overlay} />
      <div className="flex flex-wrap gap-1.5">
        {canOpenSubflow && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() =>
              onOpenSubflow?.({
                ownerKind: "transition",
                nodeId: edgeId,
                slotKey,
                label: `${title}: ${displayName}`,
              })
            }
          >
            <LayersIcon className="size-3" />
            {workflowT("workflows.text.open_subflow", { defaultValue: "Open Subflow" })}
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 text-xs"
          onClick={() => setExpanded((v) => !v)}
        >
          {expanded ? <ChevronUpIcon className="size-3" /> : <ChevronDownIcon className="size-3" />}
          {workflowT(expanded ? "workflows.text.hide_technical" : "workflows.text.show_technical")}
        </Button>
      </div>
      {expanded && (
        <div className="flex flex-col gap-1.5 border-t pt-2">
          <span className="truncate font-mono text-[10px] text-muted-foreground">
            {activity.type} · #{activity.id}
          </span>
          <SlotTelemetrySection instanceId={instanceId} activity={activity} overlay={overlay} />
        </div>
      )}
    </div>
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
