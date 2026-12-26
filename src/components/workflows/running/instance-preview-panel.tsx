import {
  ActivityIcon,
  BanIcon,
  DownloadIcon,
  PencilRulerIcon,
  Trash2Icon,
} from "lucide-react"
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
  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={() => onInspectExecution(id)}>
        <ActivityIcon className="size-3.5" />
        Inspect Execution Graph & Steps
      </Button>
      {summary.definitionId && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onOpenDefinition(summary.definitionId as string)}
        >
          <PencilRulerIcon className="size-3.5" />
          Open Definition
        </Button>
      )}
      {summary.status === "Running" && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => onCancel(id)}
        >
          <BanIcon className="size-3.5" />
          Cancel
        </Button>
      )}
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => onExport(id)}
      >
        <DownloadIcon className="size-3.5" />
        Export
      </Button>
    </div>
  )
}

export function InstancePreviewPanel(props: Readonly<InstancePreviewPanelProps>) {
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
  const duration = computeInstanceDurationMs(
    summary.createdAt,
    summary.finishedAt
  )
  const incidents = toSafeNumber(summary.incidentCount, 0)

  return (
    <WorkflowResponsivePanel
      open={open}
      onOpenChange={onOpenChange}
      title={summary.name || workflowTitle || "Workflow Instance"}
      description={`Instance #${id}`}
      fullPageLabel="Inspect Steps"
      onOpenFullPage={() => onInspectExecution(id)}
    >
      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-4 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <InstanceStatusBadge
              status={summary.status}
              subStatus={summary.subStatus}
            />
            <Badge variant="secondary" className="font-mono text-xs">
              v{summary.version ?? 1}
            </Badge>
            {incidents > 0 && (
              <Badge
                variant="outline"
                className="border-destructive/40 bg-destructive/10 text-xs text-destructive"
              >
                {incidents} incident(s)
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

          <div className="grid grid-cols-2 gap-3 rounded-xl border bg-muted/20 p-3 text-xs">
            <div className="min-w-0">
              <span className="text-muted-foreground">Instance ID</span>
              <p className="mt-0.5 truncate font-mono font-medium">{id}</p>
            </div>
            <div className="min-w-0">
              <span className="text-muted-foreground">Correlation ID</span>
              <p className="mt-0.5 truncate font-mono font-medium">
                {summary.correlationId || "—"}
              </p>
            </div>
            <div className="min-w-0">
              <span className="text-muted-foreground">Started</span>
              <p className="mt-0.5 truncate font-medium">
                {formatRelativeTimestamp(summary.createdAt)}
              </p>
            </div>
            <div className="min-w-0">
              <span className="text-muted-foreground">Duration</span>
              <p className="mt-0.5 truncate font-mono font-medium">
                {formatDurationMs(duration)}
              </p>
            </div>
          </div>

          <div className="border-t pt-3">
            <Button
              type="button"
              variant="outline"
              size="sm"
              className="text-destructive hover:bg-destructive/10"
              onClick={() => onDelete(summary)}
            >
              <Trash2Icon className="size-3.5" />
              Delete Execution Record
            </Button>
          </div>
        </div>
      </ScrollArea>
    </WorkflowResponsivePanel>
  )
}
