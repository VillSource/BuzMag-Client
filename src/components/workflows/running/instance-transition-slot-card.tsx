import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ChevronDownIcon, ChevronUpIcon, LayersIcon, ZapIcon } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { SlotTelemetrySection } from "@/components/workflows/running/instance-transition-telemetry"
import { ActivityStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import { shortActivityTypeName } from "@/lib/workflows/elsa-flowchart-helpers"
import { formatDurationMs } from "@/lib/workflows/elsa-instance-parsers"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type { ActivityExecutionOverlay, ElsaActivityJson } from "@/lib/workflows/workflow-types"

const CONTAINER_TYPES = new Set(["Elsa.Flowchart", "Elsa.Sequence", "Elsa.StateMachine"])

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
        {canceled > 0
          ? workflowT("workflowsUi.running.transition.canceledCount", { count: canceled })
          : ""}
      </span>
      {overlay.durationMs !== null && overlay.durationMs !== undefined && (
        <span className="font-mono">{formatDurationMs(overlay.durationMs)}</span>
      )}
    </div>
  )
}

export function TransitionSlotCard(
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
