import * as React from "react"
import { cn } from "cn"
import {
  ChevronDownIcon,
  ChevronRightIcon,
  LayersIcon,
} from "lucide-react"
import type { WorkflowExecutionLogRecord } from "@/api/generated/types/WorkflowExecutionLogRecord"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  InspectStatusIcon,
  InspectStatusPill,
} from "@/components/workflows/canvas/elsa-inspect-node-parts"
import { InstanceJournalTimeline } from "@/components/workflows/running/instance-journal-timeline"
import { INSPECT_STATUS_STYLES } from "@/lib/workflows/elsa-inspect-styles"
import {
  formatDurationMs,
  formatRelativeTimestamp,
} from "@/lib/workflows/elsa-instance-parsers"
import type {
  ExecutionStoryMilestone,
  InspectHoverTarget,
} from "@/lib/workflows/workflow-types"

function resolveMilestoneTimeLabel(milestone: ExecutionStoryMilestone): string {
  if (milestone.startedAt) return formatRelativeTimestamp(milestone.startedAt)
  return milestone.status === "waiting" ? "Active now" : "—"
}

function resolveMilestoneBorder(
  status: ExecutionStoryMilestone["status"],
  selected: boolean
): string {
  if (selected) return "border-primary bg-primary/8"
  if (status === "waiting") return "border-sky-500/50 bg-sky-500/[0.06]"
  if (status === "faulted") return "border-destructive/50 bg-destructive/[0.06]"
  return "bg-card hover:border-foreground/25"
}

function StoryMilestoneRuns({
  milestone,
  onSelect,
}: Readonly<{
  milestone: ExecutionStoryMilestone
  onSelect: (milestone: ExecutionStoryMilestone) => void
}>) {
  const [expanded, setExpanded] = React.useState(false)
  if (!milestone.isLoopGroup || !milestone.runs?.length) return null

  return (
    <>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="mt-1.5 inline-flex items-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground"
      >
        {expanded ? <ChevronDownIcon className="size-3" /> : <ChevronRightIcon className="size-3" />}
        <span>{expanded ? "Hide individual runs" : `Show all ${milestone.count} runs`}</span>
      </button>

      {expanded && (
        <div className="mt-2 flex flex-col gap-1 border-t pt-2">
          {milestone.runs.map((run) => (
            <div
              key={run.id}
              className="flex items-center justify-between gap-2 rounded-lg bg-muted/40 px-2 py-1 text-[10px]"
            >
              <span className="font-medium text-foreground">Run #{run.runNumber}</span>
              <span className="text-muted-foreground">{formatRelativeTimestamp(run.startedAt)}</span>
              <span className="font-mono text-muted-foreground">{formatDurationMs(run.durationMs)}</span>
            </div>
          ))}
          {milestone.hasSubflow && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onSelect(milestone)
              }}
              className="mt-0.5 inline-flex items-center gap-1 self-start text-[10px] font-semibold text-primary hover:underline"
            >
              <LayersIcon className="size-3" />
              Inspect subflow & telemetry
            </button>
          )}
        </div>
      )}
    </>
  )
}

function StoryMilestoneCard({
  milestone,
  isSelected,
  onSelect,
  onHover,
}: Readonly<{
  milestone: ExecutionStoryMilestone
  isSelected: boolean
  onSelect: (milestone: ExecutionStoryMilestone) => void
  onHover: (target: InspectHoverTarget | null) => void
}>) {
  const hoverTarget: InspectHoverTarget = { nodeId: milestone.nodeId, edgeId: milestone.edgeId }
  const hasDuration = milestone.durationMs !== null && milestone.durationMs !== undefined

  return (
    <div
      onMouseEnter={() => onHover(hoverTarget)}
      onMouseLeave={() => onHover(null)}
      className={cn(
        "rounded-xl border p-2.5 text-left transition-colors",
        resolveMilestoneBorder(milestone.status, isSelected)
      )}
    >
      <button
        type="button"
        onClick={() => onSelect(milestone)}
        className="flex w-full flex-col gap-1 text-left"
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="inline-flex h-4 min-w-4 shrink-0 items-center justify-center rounded-full bg-muted px-1 font-mono text-[9px] font-bold text-muted-foreground">
              {milestone.order}
            </span>
            <InspectStatusIcon
              status={milestone.status}
              className={cn("size-3.5 shrink-0", INSPECT_STATUS_STYLES[milestone.status].iconClass)}
            />
            <span className="truncate text-xs font-semibold">{milestone.title}</span>
          </div>
          {milestone.status === "waiting" && <InspectStatusPill status="waiting" compact />}
        </div>

        {milestone.subtitle && (
          <p className="line-clamp-2 text-[11px] text-muted-foreground">{milestone.subtitle}</p>
        )}

        <div className="flex items-center justify-between gap-2 text-[10px] text-muted-foreground">
          <span>{resolveMilestoneTimeLabel(milestone)}</span>
          {hasDuration && <span className="font-mono">{formatDurationMs(milestone.durationMs)}</span>}
        </div>
      </button>

      <StoryMilestoneRuns milestone={milestone} onSelect={onSelect} />
    </div>
  )
}

export interface InstanceExecutionStoryProps {
  milestones: ExecutionStoryMilestone[]
  rawJournal: WorkflowExecutionLogRecord[]
  selectedNodeId: string | null
  selectedEdgeId: string | null
  onSelectMilestone: (milestone: ExecutionStoryMilestone) => void
  onSelectRawActivity: (activityId: string) => void
  onHoverTarget: (target: InspectHoverTarget | null) => void
}

export function InstanceExecutionStory({
  milestones,
  rawJournal,
  selectedNodeId,
  selectedEdgeId,
  onSelectMilestone,
  onSelectRawActivity,
  onHoverTarget,
}: Readonly<InstanceExecutionStoryProps>) {
  const [tab, setTab] = React.useState<"story" | "raw">("story")

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-2">
        <div className="grid w-full grid-cols-2 rounded-lg bg-muted p-0.5 text-xs">
          <button
            type="button"
            onClick={() => setTab("story")}
            className={cn(
              "rounded-md px-2 py-1 font-medium transition-colors",
              tab === "story" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Story ({milestones.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("raw")}
            className={cn(
              "rounded-md px-2 py-1 font-medium transition-colors",
              tab === "raw" ? "bg-background text-foreground shadow-2xs" : "text-muted-foreground hover:text-foreground"
            )}
          >
            Raw Log ({rawJournal.length})
          </button>
        </div>
      </div>

      {tab === "raw" ? (
        <div className="min-h-0 flex-1 overflow-hidden">
          <InstanceJournalTimeline
            records={rawJournal}
            selectedNodeId={selectedNodeId}
            onSelectActivityNode={onSelectRawActivity}
          />
        </div>
      ) : (
        <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
          <div className="flex flex-col gap-2 p-2.5">
            {milestones.length === 0 ? (
              <p className="py-8 text-center text-xs text-muted-foreground">
                No execution milestones recorded yet.
              </p>
            ) : (
              milestones.map((ms) => {
                const isSelected = Boolean(
                  (ms.edgeId && ms.edgeId === selectedEdgeId) ||
                    (!ms.edgeId && ms.nodeId && ms.nodeId === selectedNodeId)
                )
                return (
                  <StoryMilestoneCard
                    key={ms.id}
                    milestone={ms}
                    isSelected={isSelected}
                    onSelect={onSelectMilestone}
                    onHover={onHoverTarget}
                  />
                )
              })
            )}
          </div>
        </ScrollArea>
      )}
    </div>
  )
}
