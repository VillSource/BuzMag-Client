import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import { ChevronRightIcon } from "lucide-react"
import { InspectStatusIcon } from "@/components/workflows/canvas/elsa-inspect-node-parts"
import type {
  InspectExecutionStatus,
  InspectHoverTarget,
  WorkflowExecutionSummary,
  WorkflowJourneyStep,
} from "@/lib/workflows/workflow-types"

function resolveStepChipClass(status: InspectExecutionStatus, selected: boolean): string {
  const ring = selected ? "ring-2 ring-primary/45 " : ""
  if (status === "waiting" || status === "running") {
    return `${ring}border-sky-500/50 bg-sky-500/12 text-sky-700 dark:text-sky-300`
  }
  if (status === "faulted") {
    return `${ring}border-destructive/50 bg-destructive/12 text-destructive`
  }
  return `${ring}border-emerald-500/35 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300`
}

function JourneyStepPill({
  step,
  isSelected,
  onSelect,
  onHover,
}: Readonly<{
  step: WorkflowJourneyStep
  isSelected: boolean
  onSelect: (nodeId: string) => void
  onHover: (target: InspectHoverTarget | null) => void
}>) {
  return (
    <button
      type="button"
      onClick={() => onSelect(step.nodeId)}
      onMouseEnter={() => onHover({ nodeId: step.nodeId })}
      onMouseLeave={() => onHover(null)}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium transition-all hover:brightness-95",
        resolveStepChipClass(step.status, isSelected)
      )}
    >
      <span className="font-mono text-[10px] opacity-75">{step.order}.</span>
      <InspectStatusIcon status={step.status} className="size-3 shrink-0" />
      <span className="max-w-[140px] truncate">{step.label}</span>
      {step.visitCount > 1 && (
        <span className="rounded bg-background/60 px-1 font-mono text-[9px] font-semibold">
          ×{step.visitCount}
        </span>
      )}
    </button>
  )
}

export interface InstanceStatusJourneyBarProps {
  summary: WorkflowExecutionSummary
  selectedNodeId: string | null
  onSelectNode: (nodeId: string) => void
  onHoverTarget: (target: InspectHoverTarget | null) => void
}

export function InstanceStatusJourneyBar({
  summary,
  selectedNodeId,
  onSelectNode,
  onHoverTarget,
}: Readonly<InstanceStatusJourneyBarProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (summary.totalCount === 0 || summary.journeySteps.length === 0) return null

  return (
    <div className="flex shrink-0 items-center justify-between gap-3 border-b bg-muted/20 px-3 py-1.5 md:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto">
        <span className="mr-1 shrink-0 text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
          {workflowT("workflows.text.path", { defaultValue: "Path" })}
        </span>
        {summary.journeySteps.map((step, idx) => (
          <div key={step.id} className="flex shrink-0 items-center gap-1">
            {idx > 0 && <ChevronRightIcon className="size-3 shrink-0 text-muted-foreground/60" />}
            <JourneyStepPill
              step={step}
              isSelected={selectedNodeId === step.nodeId}
              onSelect={onSelectNode}
              onHover={onHoverTarget}
            />
          </div>
        ))}
      </div>

      <span className="hidden max-w-[360px] shrink-0 truncate text-[11px] text-muted-foreground lg:inline">
        {summary.headline} · {summary.subtext}
      </span>
    </div>
  )
}
