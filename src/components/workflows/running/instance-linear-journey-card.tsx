import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import { ChevronDownIcon, ChevronRightIcon } from "lucide-react"
import {
  InspectStatusIcon,
  InspectStatusPill,
} from "@/components/workflows/canvas/elsa-inspect-node-parts"
import { INSPECT_STATUS_STYLES } from "@/lib/workflows/elsa-inspect-styles"
import { formatDurationMs, formatRelativeTimestamp } from "@/lib/workflows/elsa-instance-parsers"
import type {
  ExecutionStoryMilestone,
  InspectExecutionStatus,
} from "@/lib/workflows/workflow-types"

const JOURNEY_CARD_BORDER: Record<InspectExecutionStatus, string> = {
  completed: "border-emerald-500/40",
  waiting: "border-sky-500 ring-2 ring-sky-500/25",
  running: "border-sky-500 ring-2 ring-sky-500/25",
  faulted: "border-destructive ring-2 ring-destructive/25",
  unreached: "border-border",
}

function JourneyRunsAccordion({ milestone }: Readonly<{ milestone: ExecutionStoryMilestone }>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [expanded, setExpanded] = React.useState(false)
  if (!milestone.isLoopGroup || !milestone.runs?.length) return null

  return (
    <div className="mt-2 border-t pt-2">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground hover:text-foreground"
      >
        {expanded ? (
          <ChevronDownIcon className="size-3.5" />
        ) : (
          <ChevronRightIcon className="size-3.5" />
        )}
        {expanded
          ? workflowT("workflows.text.hide_loop_runs")
          : workflowT("workflows.text.expand_runs", { count: milestone.count })}
      </button>

      {expanded && (
        <div className="mt-2 grid gap-1.5">
          {milestone.runs.map((run) => (
            <div
              key={run.id}
              className="flex items-center justify-between gap-2 rounded-lg border bg-muted/30 px-2.5 py-1.5 text-[11px]"
            >
              <span className="font-medium">
                {workflowT("workflows.text.run_number", { number: run.runNumber })}
              </span>
              <span className="text-muted-foreground">
                {formatRelativeTimestamp(run.startedAt)}
              </span>
              <span className="font-mono text-muted-foreground">
                {formatDurationMs(run.durationMs)}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}

export function JourneyStepCard({
  milestone,
  isSelected,
  onSelect,
}: Readonly<{
  milestone: ExecutionStoryMilestone
  isSelected: boolean
  onSelect: (milestone: ExecutionStoryMilestone) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const cardRing = isSelected
    ? "border-primary ring-2 ring-primary/35"
    : JOURNEY_CARD_BORDER[milestone.status]
  const hasDuration = milestone.durationMs !== null && milestone.durationMs !== undefined

  return (
    <div
      className={cn("w-full rounded-2xl border bg-card p-3.5 shadow-xs transition-all", cardRing)}
    >
      <button
        type="button"
        onClick={() => onSelect(milestone)}
        className="flex w-full flex-col gap-1.5 text-left"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <span className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-muted font-mono text-[10px] font-bold">
              {milestone.order}
            </span>
            <InspectStatusIcon
              status={milestone.status}
              className={cn("size-4 shrink-0", INSPECT_STATUS_STYLES[milestone.status].iconClass)}
            />
            <span className="truncate text-sm font-semibold">{milestone.title}</span>
          </div>
          <InspectStatusPill status={milestone.status} />
        </div>

        {milestone.subtitle && (
          <p className="text-xs text-muted-foreground">{milestone.subtitle}</p>
        )}

        <div className="flex items-center justify-between gap-2 pt-0.5 text-[11px] text-muted-foreground">
          <span>
            {milestone.startedAt
              ? formatRelativeTimestamp(milestone.startedAt)
              : workflowT("workflows.text.active")}
          </span>
          {hasDuration && (
            <span className="font-mono">{formatDurationMs(milestone.durationMs)}</span>
          )}
        </div>
      </button>

      <JourneyRunsAccordion milestone={milestone} />
    </div>
  )
}
