import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  BanIcon,
  DownloadIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PencilRulerIcon,
  RefreshCwIcon,
} from "lucide-react"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { InstanceStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import { toSafeNumber } from "@/lib/workflows/elsa-api-parsers"
import {
  computeInstanceDurationMs,
  formatDurationMs,
} from "@/lib/workflows/elsa-instance-parsers"

export interface InstanceExecutionTopBarProps {
  instance: WorkflowInstanceModel
  workflowName?: string | null
  isMobile: boolean
  autoPoll: boolean
  showJournal?: boolean
  showInspector?: boolean
  onBack: () => void
  onToggleAutoPoll: (enabled: boolean) => void
  onRefresh: () => void
  onOpenDefinition?: () => void
  onCancel: () => void
  onExport: () => void
  onToggleJournal?: () => void
  onToggleInspector?: () => void
}

function InstanceTopRightControls({
  isRunning,
  isMobile,
  autoPoll,
  showInspector,
  onToggleAutoPoll,
  onRefresh,
  onOpenDefinition,
  onCancel,
  onExport,
  onToggleInspector,
}: {
  isRunning: boolean
  isMobile: boolean
  autoPoll: boolean
  showInspector?: boolean
  onToggleAutoPoll: (enabled: boolean) => void
  onRefresh: () => void
  onOpenDefinition?: () => void
  onCancel: () => void
  onExport: () => void
  onToggleInspector?: () => void
}) {
  return (
    <div className="flex shrink-0 items-center gap-1.5">
      {isRunning && (
        <div className="hidden items-center gap-1.5 rounded-lg border bg-muted/30 px-2 py-1 text-xs md:flex">
          <span className="text-muted-foreground">Live</span>
          <Switch
            checked={autoPoll}
            onCheckedChange={(v) => onToggleAutoPoll(Boolean(v))}
          />
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        title="Refresh execution telemetry"
        onClick={onRefresh}
      >
        <RefreshCwIcon className="size-3.5" />
      </Button>

      {onOpenDefinition && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onOpenDefinition}
        >
          <PencilRulerIcon className="size-3.5" />
          <span className="hidden md:inline">Studio</span>
        </Button>
      )}

      {isRunning && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="text-destructive"
          onClick={onCancel}
        >
          <BanIcon className="size-3.5" />
          <span className="hidden sm:inline">Cancel</span>
        </Button>
      )}

      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        title="Export instance JSON"
        onClick={onExport}
      >
        <DownloadIcon className="size-3.5" />
      </Button>

      {!isMobile && onToggleInspector && (
        <Button
          type="button"
          variant={showInspector ? "secondary" : "ghost"}
          size="icon-sm"
          title="Toggle Execution Details"
          onClick={onToggleInspector}
        >
          <PanelRightIcon className="size-4" />
        </Button>
      )}
    </div>
  )
}

export function InstanceExecutionTopBar(props: InstanceExecutionTopBarProps) {
  const {
    instance,
    workflowName,
    isMobile,
    autoPoll,
    showJournal,
    showInspector,
    onBack,
    onToggleAutoPoll,
    onRefresh,
    onOpenDefinition,
    onCancel,
    onExport,
    onToggleJournal,
    onToggleInspector,
  } = props

  const duration = computeInstanceDurationMs(
    instance.createdAt,
    instance.finishedAt
  )
  const incidents = toSafeNumber(instance.incidentCount, 0)
  const title = instance.name || workflowName || "Workflow Execution"

  return (
    <header className="flex shrink-0 items-center justify-between gap-2 border-b bg-background px-3 py-2 md:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title="Back to Running"
          onClick={onBack}
        >
          <ArrowLeftIcon className="size-4" />
        </Button>

        {!isMobile && onToggleJournal && (
          <Button
            type="button"
            variant={showJournal ? "secondary" : "ghost"}
            size="icon-sm"
            title="Toggle Step Journal"
            onClick={onToggleJournal}
          >
            <PanelLeftIcon className="size-4" />
          </Button>
        )}

        <div className="min-w-0">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="min-w-0 truncate text-sm font-semibold">
              {title}
            </span>
            <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
              v{instance.version ?? 1}
            </Badge>
          </div>
          <p className="hidden truncate font-mono text-[11px] text-muted-foreground sm:block">
            #{instance.id?.slice(0, 16)} · {formatDurationMs(duration)}
          </p>
        </div>

        <div className="shrink-0">
          <InstanceStatusBadge
            status={instance.status}
            subStatus={instance.subStatus}
          />
        </div>

        {incidents > 0 && (
          <Badge
            variant="outline"
            className="hidden gap-1 border-destructive/40 bg-destructive/10 text-xs text-destructive md:inline-flex"
          >
            <AlertTriangleIcon className="size-3" />
            {incidents}
          </Badge>
        )}
      </div>

      <InstanceTopRightControls
        isRunning={instance.status === "Running"}
        isMobile={isMobile}
        autoPoll={autoPoll}
        showInspector={showInspector}
        onToggleAutoPoll={onToggleAutoPoll}
        onRefresh={onRefresh}
        onOpenDefinition={onOpenDefinition}
        onCancel={onCancel}
        onExport={onExport}
        onToggleInspector={onToggleInspector}
      />
    </header>
  )
}
