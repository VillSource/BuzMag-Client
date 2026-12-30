import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { ActivityIcon, BanIcon, DownloadIcon, PencilRulerIcon, Trash2Icon } from "lucide-react"
import type { WorkflowInstanceSummary } from "@/api/generated/types/WorkflowInstanceSummary"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { WorkflowResponsivePanel } from "@/components/workflows/shared/workflow-responsive-panel"
import { InstanceStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import { toSafeNumber } from "@/lib/workflows/elsa-api-parsers"
import {
  computeInstanceDurationMs,
  formatDurationMs,
  formatRelativeTimestamp,
} from "@/lib/workflows/elsa-instance-parsers"

export interface InstancePreviewPanelProps {
  summary: WorkflowInstanceSummary | null
  workflowTitle?: string
  open: boolean
  onOpenChange: (open: boolean) => void
  onInspectExecution: (instanceId: string) => void
  onOpenDefinition: (definitionId: string) => void
  onCancel: (instanceId: string) => void
  onExport: (instanceId: string) => void
  onDelete: (item: WorkflowInstanceSummary) => void
}

function InstancePreviewActionButtons({
  summary,
  id,
  onInspectExecution,
  onOpenDefinition,
  onCancel,
  onExport,
}: Readonly<{
  summary: WorkflowInstanceSummary
  id: string
  onInspectExecution: (instanceId: string) => void
  onOpenDefinition: (definitionId: string) => void
  onCancel: (instanceId: string) => void
  onExport: (instanceId: string) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => onInspectExecution(id)}>
        <ActivityIcon className="size-3.5" />
        {workflowT("workflows.text.inspect_execution_graph_steps", {
          defaultValue: "Inspect Execution Graph & Steps",
        })}
      </Button>
      {summary.definitionId && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onOpenDefinition(summary.definitionId as string)}
        >
          <PencilRulerIcon className="size-3.5" />
          {workflowT("workflows.text.open_definition", { defaultValue: "Open Definition" })}
        </Button>
      )}
      {summary.status === "Running" && (
        <Button type="button" variant="outline" size="sm" onClick={() => onCancel(id)}>
          <BanIcon className="size-3.5" />
          {workflowT("workflows.text.cancel", { defaultValue: "Cancel" })}
        </Button>
      )}
      <Button type="button" variant="outline" size="sm" onClick={() => onExport(id)}>
        <DownloadIcon className="size-3.5" />
        {workflowT("workflows.text.export", { defaultValue: "Export" })}
      </Button>
    </div>
  )
}

function InstancePreviewMetadataGrid({
  id,
  correlationId,
  createdAt,
  duration,
}: Readonly<{
  id: string
  correlationId?: string | null
  createdAt?: string | null
  duration: number | null
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="grid grid-cols-2 gap-3 rounded-xl border bg-muted/20 p-3 text-xs">
      <div className="min-w-0">
        <span className="text-muted-foreground">
          {workflowT("workflows.text.instance_id", { defaultValue: "Instance ID" })}
        </span>
        <p className="mt-0.5 truncate font-mono font-medium">{id}</p>
      </div>
      <div className="min-w-0">
        <span className="text-muted-foreground">
          {workflowT("workflows.text.correlation_id", { defaultValue: "Correlation ID" })}
        </span>
        <p className="mt-0.5 truncate font-mono font-medium">{correlationId || "—"}</p>
      </div>
      <div className="min-w-0">
        <span className="text-muted-foreground">
          {workflowT("workflows.text.started", { defaultValue: "Started" })}
        </span>
        <p className="mt-0.5 truncate font-medium">{formatRelativeTimestamp(createdAt)}</p>
      </div>
      <div className="min-w-0">
        <span className="text-muted-foreground">
          {workflowT("workflows.text.duration_2", { defaultValue: "Duration" })}
        </span>
        <p className="mt-0.5 truncate font-mono font-medium">{formatDurationMs(duration)}</p>
      </div>
    </div>
  )
}

export function InstancePreviewPanel(props: Readonly<InstancePreviewPanelProps>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const {
    summary,
    workflowTitle,
    open,
    onOpenChange,
    onInspectExecution,
    onOpenDefinition,
    onCancel,
    onExport,
    onDelete,
  } = props

  if (!summary?.id) return null
  const id = summary.id
  const duration = computeInstanceDurationMs(summary.createdAt, summary.finishedAt)
  const incidents = toSafeNumber(summary.incidentCount, 0)

  return (
    <WorkflowResponsivePanel
      open={open}
      onOpenChange={onOpenChange}
      title={summary.name || workflowTitle || workflowT("workflowsUi.running.preview.defaultTitle")}
      description={workflowT("workflowsUi.running.preview.instanceNumber", { id })}
      fullPageLabel={workflowT("workflowsUi.running.preview.inspectSteps")}
      onOpenFullPage={() => onInspectExecution(id)}
    >
      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-4 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <InstanceStatusBadge status={summary.status} subStatus={summary.subStatus} />
            <Badge variant="secondary" className="font-mono text-xs">
              v{summary.version ?? 1}
            </Badge>
            {incidents > 0 && (
              <Badge
                variant="outline"
                className="border-destructive/40 bg-destructive/10 text-xs text-destructive"
              >
                {incidents}{" "}
                {_resumeT("workflows.text.resume_4091fc46ce", { defaultValue: "incident(s)" })}
              </Badge>
            )}
          </div>

          <InstancePreviewActionButtons
            summary={summary}
            id={id}
            onInspectExecution={onInspectExecution}
            onOpenDefinition={onOpenDefinition}
            onCancel={onCancel}
            onExport={onExport}
          />

          <InstancePreviewMetadataGrid
            id={id}
            correlationId={summary.correlationId}
            createdAt={summary.createdAt}
            duration={duration}
          />

          <div className="border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => onDelete(summary)}
            >
              <Trash2Icon className="size-3.5" />
              {workflowT("workflows.text.delete_execution_record", {
                defaultValue: "Delete Execution Record",
              })}
            </Button>
          </div>
        </div>
      </ScrollArea>
    </WorkflowResponsivePanel>
  )
}
