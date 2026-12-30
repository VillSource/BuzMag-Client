import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { AlertTriangleIcon, MousePointerClickIcon } from "lucide-react"
import type { ActivityExecutionRecord } from "@/api/generated/types/ActivityExecutionRecord"
import { ActivityStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import {
  computeInstanceDurationMs,
  formatDurationMs,
  formatRelativeTimestamp,
} from "@/lib/workflows/elsa-instance-parsers"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"

export function JsonPayloadCard({
  title,
  payload,
}: Readonly<{
  title: string
  payload: unknown
}>) {
  if (
    payload === null ||
    payload === undefined ||
    (typeof payload === "object" && Object.keys(payload as object).length === 0)
  ) {
    return null
  }
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold text-muted-foreground">{title}</span>
      <pre className="max-h-44 overflow-auto rounded-lg border bg-muted/40 p-2 font-mono text-[11px] leading-relaxed">
        {JSON.stringify(payload, null, 2)}
      </pre>
    </div>
  )
}

function StepExecutionVisitCard({
  rec,
  visitIndex,
  fallbackLabel,
}: Readonly<{
  rec: ActivityExecutionRecord
  visitIndex: number
  fallbackLabel: string
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const dur = computeInstanceDurationMs(rec.startedAt, rec.completedAt)

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border bg-card p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-xs font-semibold">
          {_resumeT("workflows.text.resume_928adfcb68", { defaultValue: "Visit #" })}
          {visitIndex + 1} · {rec.activityName || fallbackLabel}
        </span>
        <div className="shrink-0">
          <ActivityStatusBadge status={rec.status} />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
        <span>
          {_resumeT("workflows.text.resume_fe3824e96c", { defaultValue: "Started:" })}{" "}
          {formatRelativeTimestamp(rec.startedAt)}
        </span>
        <span className="text-right font-mono">
          {workflowT("workflows.text.duration", { defaultValue: "Duration:" })}{" "}
          {formatDurationMs(dur)}
        </span>
      </div>

      {rec.exception && (
        <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
          <div className="flex min-w-0 items-center gap-1.5 font-semibold">
            <AlertTriangleIcon className="size-3.5 shrink-0" />
            <span className="min-w-0 break-words">
              {typeof rec.exception.type === "string" && rec.exception.type
                ? rec.exception.type
                : workflowT("workflowsUi.running.inspector.exceptionFallback")}
            </span>
          </div>
          <p className="mt-1 font-mono text-[11px] break-words">
            {String(rec.exception.message ?? "")}
          </p>
        </div>
      )}

      <JsonPayloadCard
        title={workflowT("workflows.text.evaluated_activity_inputs_state", {
          defaultValue: "Evaluated Activity Inputs (State)",
        })}
        payload={rec.activityState}
      />
      <JsonPayloadCard
        title={workflowT("workflows.text.outputs", { defaultValue: "Outputs" })}
        payload={rec.outputs}
      />
      <JsonPayloadCard
        title={workflowT("workflows.text.properties", { defaultValue: "Properties" })}
        payload={rec.properties}
      />
    </div>
  )
}

export function SelectedStepExecutions({
  selectedNode,
  executions,
  isLoading,
}: Readonly<{
  selectedNode: ElsaCanvasNode | null
  executions: ActivityExecutionRecord[]
  isLoading?: boolean
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (!selectedNode) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs text-muted-foreground">
        <MousePointerClickIcon className="size-5 opacity-60" />
        <p className="max-w-[220px]">
          {workflowT(
            "workflows.text.select_any_activity_node_on_the_canvas_or_a_step_in_the_journal_to_ins",
            {
              defaultValue:
                "Select any activity node on the canvas or a step in the journal to inspect evaluated inputs, outputs, and exceptions.",
            }
          )}
        </p>
      </div>
    )
  }

  if (isLoading) {
    return (
      <p className="py-8 text-center text-xs text-muted-foreground">
        {workflowT("workflows.text.loading_step_execution_telemetry", {
          defaultValue: "Loading step execution telemetry...",
        })}
      </p>
    )
  }

  if (executions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
        <strong className="break-words">{selectedNode.data.label}</strong>{" "}
        {workflowT("workflows.text.has_not_been_executed_in_this_workflow_run", {
          defaultValue: "has not been executed in this workflow run.",
        })}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {executions.map((rec, idx) => (
        <StepExecutionVisitCard
          key={rec.id ?? idx}
          rec={rec}
          visitIndex={idx}
          fallbackLabel={selectedNode.data.label}
        />
      ))}
    </div>
  )
}
