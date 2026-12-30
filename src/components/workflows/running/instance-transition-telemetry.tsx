import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { AlertTriangleIcon } from "lucide-react"
import type { ActivityExecutionRecord } from "@/api/generated/types/ActivityExecutionRecord"
import { ActivityStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import { useWorkflowActivityExecutions } from "@/hooks/use-workflow-instances"
import {
  computeInstanceDurationMs,
  formatDurationMs,
  formatRelativeTimestamp,
} from "@/lib/workflows/elsa-instance-parsers"
import type { ActivityExecutionOverlay, ElsaActivityJson } from "@/lib/workflows/workflow-types"

function isNonEmptyPayload(payload: unknown): boolean {
  if (payload === null || payload === undefined) return false
  return typeof payload !== "object" || Object.keys(payload as object).length > 0
}

function PayloadPreview({ title, payload }: Readonly<{ title: string; payload: unknown }>) {
  if (!isNonEmptyPayload(payload)) return null
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-semibold text-muted-foreground">{title}</span>
      <pre className="max-h-36 overflow-auto rounded-md border bg-muted/40 p-2 font-mono text-[10px] leading-relaxed">
        {JSON.stringify(payload, null, 2)}
      </pre>
    </div>
  )
}

function ExecutionRecordList({ records }: Readonly<{ records: ActivityExecutionRecord[] }>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  if (records.length === 0) {
    return (
      <p className="py-2 text-[11px] text-muted-foreground">
        {workflowT("workflows.text.no_execution_records_for_this_activity_yet", {
          defaultValue: "No execution records for this activity yet.",
        })}
      </p>
    )
  }
  return (
    <div className="flex flex-col gap-2">
      {records.map((rec, idx) => {
        const dur = computeInstanceDurationMs(rec.startedAt, rec.completedAt)
        return (
          <div
            key={rec.id ?? idx}
            className="flex flex-col gap-1.5 rounded-lg border bg-background p-2"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-medium">
                {_resumeT("workflows.text.resume_3141ef4f8e", { defaultValue: "Run #" })}
                {idx + 1} · {formatRelativeTimestamp(rec.startedAt)}
              </span>
              <ActivityStatusBadge status={rec.status} />
            </div>
            <span className="font-mono text-[10px] text-muted-foreground">
              {workflowT("workflows.text.duration", { defaultValue: "Duration:" })}{" "}
              {formatDurationMs(dur)}
            </span>
            {rec.exception && (
              <div className="flex items-start gap-1.5 rounded border border-destructive/40 bg-destructive/10 p-1.5 text-[10px] text-destructive">
                <AlertTriangleIcon className="mt-0.5 size-3 shrink-0" />
                <span className="break-words font-mono">{formatExceptionText(rec.exception)}</span>
              </div>
            )}
            <PayloadPreview
              title={workflowT("workflows.text.inputs_state", { defaultValue: "Inputs (State)" })}
              payload={rec.activityState}
            />
            <PayloadPreview
              title={workflowT("workflows.text.outputs", { defaultValue: "Outputs" })}
              payload={rec.outputs}
            />
            <PayloadPreview
              title={workflowT("workflows.text.properties", { defaultValue: "Properties" })}
              payload={rec.properties}
            />
          </div>
        )
      })}
    </div>
  )
}

function formatExceptionText(exception: { message?: unknown; type?: unknown }): string {
  if (typeof exception.message === "string") {
    return exception.message
  }
  if (typeof exception.type === "string" && exception.type.length > 0) {
    return exception.type
  }
  return "Error"
}

export function SlotTelemetrySection({
  instanceId,
  activity,
  overlay,
}: Readonly<{
  instanceId: string
  activity: ElsaActivityJson
  overlay?: ActivityExecutionOverlay
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const query = useWorkflowActivityExecutions({
    instanceId,
    selectedNodeId: activity.id,
    selectedActivityNodeId: overlay?.activityNodeId || activity.nodeId || null,
  })
  if (query.isLoading) {
    return (
      <p className="py-2 text-[11px] text-muted-foreground">
        {workflowT("workflows.text.loading_telemetry", { defaultValue: "Loading telemetry..." })}
      </p>
    )
  }
  return <ExecutionRecordList records={query.data ?? []} />
}
