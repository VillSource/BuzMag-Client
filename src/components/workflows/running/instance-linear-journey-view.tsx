import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  ArrowDownIcon,
  ArrowRightIcon,
  ChevronRightIcon,
  TimerIcon,
  UserCheckIcon,
  ZapIcon,
} from "lucide-react"
import { ScrollArea } from "@/components/ui/scroll-area"
import { InspectViewModeSwitcher } from "@/components/workflows/canvas/workflow-inspect-overlays"
import { JourneyStepCard } from "@/components/workflows/running/instance-linear-journey-card"
import type {
  ExecutionStoryMilestone,
  WaitingActionSummary,
  WorkflowExecutionSummary,
  WorkflowInspectViewMode,
} from "@/lib/workflows/workflow-types"

function ActionKindIcon({ kind }: Readonly<{ kind: WaitingActionSummary["kind"] }>) {
  if (kind === "timer") return <TimerIcon className="size-3.5 text-sky-500" />
  if (kind === "user") return <UserCheckIcon className="size-3.5 text-sky-500" />
  return <ZapIcon className="size-3.5 text-sky-500" />
}

function NextActionsBranchSection({
  actions,
  onSelectEdge,
}: Readonly<{
  actions: WaitingActionSummary[]
  onSelectEdge: (edgeId: string) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  if (actions.length === 0) return null
  return (
    <div className="flex w-full flex-col items-center">
      <div className="flex flex-col items-center py-1.5 text-sky-500">
        <div className="h-5 w-0.5 border-l-2 border-dashed border-sky-500/70" />
        <ArrowDownIcon className="size-3.5" />
      </div>
      <div className="w-full rounded-2xl border border-dashed border-sky-500/50 bg-sky-500/[0.05] p-3.5">
        <div className="mb-2.5 text-xs font-semibold text-sky-700 dark:text-sky-300">
          {_resumeT("workflows.text.resume_c7eecdd5fd", { defaultValue: "What can happen next (" })}
          {actions.length})
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {actions.map((act) => (
            <button
              key={act.id}
              type="button"
              onClick={() => act.edgeId && onSelectEdge(act.edgeId)}
              className="flex items-center justify-between gap-2 rounded-xl border border-sky-500/35 bg-card px-3 py-2.5 text-left text-xs transition-colors hover:border-sky-500"
            >
              <div className="flex min-w-0 items-center gap-2">
                <ActionKindIcon kind={act.kind} />
                <div className="min-w-0">
                  <div className="truncate font-semibold">{act.label}</div>
                  {act.targetState && (
                    <div className="flex items-center gap-1 text-[10px] text-muted-foreground">
                      <ArrowRightIcon className="size-2.5 shrink-0" />
                      <span className="truncate">
                        {workflowT("workflows.text.moves_to", { defaultValue: "Moves to" })}{" "}
                        {act.targetState}
                      </span>
                    </div>
                  )}
                </div>
              </div>
              <ChevronRightIcon className="size-3.5 shrink-0 text-muted-foreground" />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

export interface InstanceLinearJourneyViewProps {
  milestones: ExecutionStoryMilestone[]
  summary: WorkflowExecutionSummary
  viewMode: WorkflowInspectViewMode
  selectedNodeId: string | null
  selectedEdgeId: string | null
  onChangeViewMode: (mode: WorkflowInspectViewMode) => void
  onSelectMilestone: (milestone: ExecutionStoryMilestone) => void
  onSelectEdge: (edgeId: string) => void
}

export function InstanceLinearJourneyView({
  milestones,
  summary,
  viewMode,
  selectedNodeId,
  selectedEdgeId,
  onChangeViewMode,
  onSelectMilestone,
  onSelectEdge,
}: Readonly<InstanceLinearJourneyViewProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="relative flex min-h-0 min-w-0 flex-1 flex-col bg-muted/20">
      <div className="flex shrink-0 items-center justify-between gap-2 border-b bg-background/80 px-3 py-2 backdrop-blur-xs">
        <InspectViewModeSwitcher value={viewMode} onChange={onChangeViewMode} />
        <span className="hidden text-xs text-muted-foreground sm:inline">
          {workflowT("workflows.text.click_any_step_to_inspect_details_telemetry", {
            defaultValue: "Click any step to inspect details & telemetry",
          })}
        </span>
      </div>

      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-6 pb-20 sm:pb-8">
          {milestones.length === 0 ? (
            <div className="rounded-2xl border border-dashed bg-card px-6 py-10 text-center text-xs text-muted-foreground">
              {workflowT("workflows.text.no_execution_steps_recorded_for_this_workflow_run_yet", {
                defaultValue: "No execution steps recorded for this workflow run yet.",
              })}
            </div>
          ) : (
            milestones.map((ms, idx) => {
              const isSelected = Boolean(
                (ms.edgeId && ms.edgeId === selectedEdgeId) ||
                (!ms.edgeId && ms.nodeId && ms.nodeId === selectedNodeId)
              )
              return (
                <div key={ms.id} className="flex w-full flex-col items-center">
                  {idx > 0 && (
                    <div className="flex flex-col items-center py-1 text-emerald-500/70">
                      <div className="h-4 w-0.5 bg-current" />
                      <ArrowDownIcon className="size-3.5" />
                    </div>
                  )}
                  <JourneyStepCard
                    milestone={ms}
                    isSelected={isSelected}
                    onSelect={onSelectMilestone}
                  />
                </div>
              )
            })
          )}

          <NextActionsBranchSection actions={summary.waitingActions} onSelectEdge={onSelectEdge} />
        </div>
      </ScrollArea>
    </div>
  )
}
