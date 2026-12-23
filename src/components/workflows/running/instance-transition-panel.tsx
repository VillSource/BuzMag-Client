import * as React from "react"
import {
  ArrowRightIcon,
  ChevronDownIcon,
  ChevronUpIcon,
  LayersIcon,
  ZapIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { SlotTelemetrySection } from "@/components/workflows/running/instance-transition-telemetry"
import { ActivityStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import { shortActivityTypeName } from "@/lib/workflows/elsa-flowchart-helpers"
import { formatDurationMs } from "@/lib/workflows/elsa-instance-parsers"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type {
  ActivityExecutionOverlay,
  ElsaActivityJson,
  ElsaCanvasEdge,
} from "@/lib/workflows/workflow-types"

const CONTAINER_TYPES = new Set([
  "Elsa.Flowchart",
  "Elsa.Sequence",
  "Elsa.StateMachine",
])

function resolveTransitionStatusLabel(edge: ElsaCanvasEdge): string {
  if (edge.data?.isActiveRunningPath) return "Running"
  return edge.data?.isExecutedPath ? "Executed" : "Not visited"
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
}: {
  slotKey: "trigger" | "action"
  title: string
  activity: ElsaActivityJson
  overlay?: ActivityExecutionOverlay
}) {
  const isContainer = CONTAINER_TYPES.has(activity.type)
  const displayName = activity.name?.trim() || shortActivityTypeName(activity.type)
  const kindLabel = activity.type === "Elsa.Sequence" ? "Sequence" : "Flowchart"

  return (
    <div className="flex items-start justify-between gap-2">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          {slotKey === "trigger" && (
            <ZapIcon className="size-3.5 shrink-0 text-emerald-500" />
          )}
          <span className="text-[11px] font-semibold text-muted-foreground">{title}</span>
          {isContainer && (
            <Badge variant="secondary" className="h-4 px-1 font-mono text-[9px]">
              {kindLabel}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 truncate text-xs font-semibold">{displayName}</p>
        <p className="truncate font-mono text-[10px] text-muted-foreground">
          {activity.type} · #{activity.id}
        </p>
      </div>
      {overlay && (
        <div className="shrink-0">
          <ActivityStatusBadge status={overlay.status} />
        </div>
      )}
    </div>
  )
}

function SlotActions({
  expanded,
  onToggle,
  onOpenSubflow,
}: {
  expanded: boolean
  onToggle: () => void
  onOpenSubflow?: () => void
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {onOpenSubflow && (
        <Button type="button" variant="outline" size="sm" className="h-7 text-xs" onClick={onOpenSubflow}>
          <LayersIcon className="size-3" />
          Open Subflow
        </Button>
      )}
      <Button type="button" variant="ghost" size="sm" className="h-7 text-xs" onClick={onToggle}>
        {expanded ? <ChevronUpIcon className="size-3" /> : <ChevronDownIcon className="size-3" />}
        {expanded ? "Hide Telemetry" : "Inspect Telemetry"}
      </Button>
    </div>
  )
}

function TransitionSlotCard({
  instanceId,
  edgeId,
  slotKey,
  title,
  activity,
  overlay,
  onOpenSubflow,
}: {
  instanceId: string
  edgeId: string
  slotKey: "trigger" | "action"
  title: string
  activity: ElsaActivityJson
  overlay?: ActivityExecutionOverlay
  onOpenSubflow?: (segment: SubflowPathSegment) => void
}) {
  const [expanded, setExpanded] = React.useState(false)
  const displayName = activity.name?.trim() || shortActivityTypeName(activity.type)
  const canOpenSubflow = CONTAINER_TYPES.has(activity.type) && Boolean(onOpenSubflow)
  const openSubflow = canOpenSubflow
    ? () => onOpenSubflow?.({ ownerKind: "transition", nodeId: edgeId, slotKey, label: `${title}: ${displayName}` })
    : undefined

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-muted/20 p-3">
      <SlotCardHeader slotKey={slotKey} title={title} activity={activity} overlay={overlay} />
      {overlay && (
        <div className="flex items-center justify-between text-[10px] text-muted-foreground">
          <span>Visits: {overlay.executionCount}</span>
          {overlay.durationMs !== undefined && <span className="font-mono">{formatDurationMs(overlay.durationMs)}</span>}
        </div>
      )}
      <SlotActions expanded={expanded} onToggle={() => setExpanded((v) => !v)} onOpenSubflow={openSubflow} />
      {expanded && <SlotTelemetrySection instanceId={instanceId} activity={activity} overlay={overlay} />}
    </div>
  )
}

export function InstanceTransitionPanel({
  instanceId,
  edge,
  executionMap,
  onOpenSubflow,
}: {
  instanceId: string
  edge: ElsaCanvasEdge
  executionMap: Map<string, ActivityExecutionOverlay>
  onOpenSubflow?: (segment: SubflowPathSegment) => void
}) {
  const transition = edge.data?.transition
  if (!transition) return null
  const hasAnySlot = Boolean(transition.trigger || transition.action)

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex flex-col gap-1 border-b px-3.5 py-3">
        <div className="flex items-center justify-between gap-2">
          <span className="truncate text-sm font-semibold">{transition.name || "Transition"}</span>
          <Badge variant={edge.data?.isExecutedPath ? "secondary" : "outline"} className="shrink-0 text-[10px]">
            {resolveTransitionStatusLabel(edge)}
          </Badge>
        </div>
        <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
          <span className="truncate font-medium text-foreground">{transition.from}</span>
          <ArrowRightIcon className="size-3 shrink-0" />
          <span className="truncate font-medium text-foreground">{transition.to}</span>
        </div>
      </div>

      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-3 p-3.5">
          {transition.trigger && (
            <TransitionSlotCard
              instanceId={instanceId}
              edgeId={edge.id}
              slotKey="trigger"
              title="Trigger"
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
              title="Action"
              activity={transition.action}
              overlay={lookupOverlay(executionMap, transition.action)}
              onOpenSubflow={onOpenSubflow}
            />
          )}
          {!hasAnySlot && (
            <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
              This transition has no trigger or action configured.
            </div>
          )}
        </div>
      </ScrollArea>
    </div>
  )
}
