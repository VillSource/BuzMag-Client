import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  AlertTriangleIcon,
  ArrowLeftIcon,
  BanIcon,
  BracesIcon,
  ChevronRightIcon,
  DownloadIcon,
  LayersIcon,
  LocateFixedIcon,
  PanelLeftIcon,
  PanelRightIcon,
  PencilRulerIcon,
  RefreshCwIcon,
} from "lucide-react"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { InspectStatusPill } from "@/components/workflows/canvas/elsa-inspect-node-parts"
import { toSafeNumber } from "@/lib/workflows/elsa-api-parsers"
import { computeInstanceDurationMs, formatDurationMs } from "@/lib/workflows/elsa-instance-parsers"
import { workflowKindLabel } from "@/lib/workflows/elsa-multi-kind"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type { ElsaWorkflowKind, WorkflowExecutionSummary } from "@/lib/workflows/workflow-types"

export interface InstanceExecutionTopBarProps {
  instance: WorkflowInstanceModel
  workflowName?: string | null
  summary: WorkflowExecutionSummary
  subflowPath: SubflowPathSegment[]
  activeKind: ElsaWorkflowKind
  isMobile: boolean
  autoPoll: boolean
  showJournal?: boolean
  showInspector?: boolean
  isDataTabActive?: boolean
  onBack: () => void
  onNavigateSubflow: (targetIndex: number) => void
  onFocusActive: () => void
  onToggleAutoPoll: (enabled: boolean) => void
  onRefresh: () => void
  onOpenDefinition?: () => void
  onCancel: () => void
  onExport: () => void
  onToggleJournal?: () => void
  onToggleInspector?: () => void
  onToggleData?: () => void
}

function InlineTitleOrBreadcrumb(
  props: Readonly<{
    title: string
    version?: number | string
    instanceId?: string
    duration: number | null
    subflowPath: SubflowPathSegment[]
    activeKind: ElsaWorkflowKind
    onNavigateSubflow: (targetIndex: number) => void
  }>
) {
  const { title, version, instanceId, duration, subflowPath, activeKind, onNavigateSubflow } = props
  if (subflowPath.length > 0) {
    return (
      <div className="flex min-w-0 items-center gap-1 overflow-x-auto text-xs">
        <LayersIcon className="size-3.5 shrink-0 text-primary" />
        <button
          type="button"
          onClick={() => onNavigateSubflow(-1)}
          className="max-w-[140px] shrink-0 truncate rounded px-1 py-0.5 font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
        >
          {title}
        </button>
        {subflowPath.map((seg, idx) => {
          const isLast = idx === subflowPath.length - 1
          return (
            <div key={`${seg.nodeId}-${seg.slotKey}`} className="flex shrink-0 items-center gap-1">
              <ChevronRightIcon className="size-3 shrink-0 text-muted-foreground" />
              <button
                type="button"
                disabled={isLast}
                onClick={() => onNavigateSubflow(idx)}
                className={
                  isLast
                    ? "max-w-[180px] truncate rounded bg-muted px-1.5 py-0.5 font-semibold text-foreground"
                    : "max-w-[120px] truncate rounded px-1 py-0.5 font-medium text-muted-foreground hover:bg-accent hover:text-foreground"
                }
              >
                {seg.label}
              </button>
            </div>
          )
        })}
        <Badge variant="outline" className="ml-1 hidden shrink-0 text-[10px] sm:inline-flex">
          {workflowKindLabel(activeKind)}
        </Badge>
      </div>
    )
  }

  return (
    <div className="min-w-0">
      <div className="flex min-w-0 items-center gap-1.5">
        <span className="min-w-0 truncate text-sm font-semibold">{title}</span>
        <Badge variant="secondary" className="shrink-0 font-mono text-[10px]">
          v{version ?? 1}
        </Badge>
      </div>
      <p className="hidden truncate font-mono text-[11px] text-muted-foreground sm:block">
        #{instanceId?.slice(0, 16)} · {formatDurationMs(duration)}
      </p>
    </div>
  )
}

function FocusAndProgressControls({
  summary,
  onFocusActive,
}: Readonly<{
  summary: WorkflowExecutionSummary
  onFocusActive: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (summary.totalCount === 0) return null
  const targetId = summary.faultedNodeId ?? summary.currentNodeId
  const isFaulted = Boolean(summary.faultedNodeId)
  return (
    <div className="hidden items-center gap-1.5 lg:flex">
      <span className="text-[11px] font-medium text-muted-foreground">
        {summary.visitedCount}/{summary.totalCount} {summary.unitLabel}
      </span>
      {targetId && (
        <Button
          type="button"
          variant={isFaulted ? "destructive" : "outline"}
          size="sm"
          className="h-7 gap-1 px-2 text-xs"
          onClick={onFocusActive}
        >
          {isFaulted ? (
            <AlertTriangleIcon className="size-3" />
          ) : (
            <LocateFixedIcon className="size-3" />
          )}
          <span>{workflowT(isFaulted ? "workflows.text.error" : "workflows.text.focus")}</span>
        </Button>
      )}
    </div>
  )
}

function DataPanelButton({
  isMobile,
  active,
  onToggleData,
}: Readonly<{
  isMobile: boolean
  active: boolean
  onToggleData?: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (isMobile || !onToggleData) return null
  return (
    <Button
      type="button"
      variant={active ? "secondary" : "outline"}
      size="sm"
      title={workflowT("workflows.text.variables_properties_input_output", {
        defaultValue: "Variables, Properties, Input & Output",
      })}
      onClick={onToggleData}
    >
      <BracesIcon className="size-3.5" />
      <span className="hidden md:inline">
        {workflowT("workflows.text.data", { defaultValue: "Data" })}
      </span>
    </Button>
  )
}

function InstanceTopRightControls(
  props: Readonly<{
    isRunning: boolean
    isMobile: boolean
    autoPoll: boolean
    showInspector?: boolean
    isDataTabActive?: boolean
    summary: WorkflowExecutionSummary
    onFocusActive: () => void
    onToggleAutoPoll: (enabled: boolean) => void
    onRefresh: () => void
    onOpenDefinition?: () => void
    onCancel: () => void
    onExport: () => void
    onToggleInspector?: () => void
    onToggleData?: () => void
  }>
) {
  const { t: workflowT } = useWorkflowTranslation()
  const {
    isRunning,
    isMobile,
    autoPoll,
    showInspector,
    isDataTabActive,
    summary,
    onFocusActive,
    onToggleAutoPoll,
    onRefresh,
    onOpenDefinition,
    onCancel,
    onExport,
    onToggleInspector,
    onToggleData,
  } = props

  return (
    <div className="flex shrink-0 items-center gap-1.5">
      <FocusAndProgressControls summary={summary} onFocusActive={onFocusActive} />
      <DataPanelButton
        isMobile={isMobile}
        active={Boolean(showInspector && isDataTabActive)}
        onToggleData={onToggleData}
      />
      {isRunning && (
        <div className="hidden items-center gap-1.5 rounded-lg border bg-muted/30 px-2 py-1 text-xs md:flex">
          <span className="text-muted-foreground">
            {workflowT("workflows.text.live", { defaultValue: "Live" })}
          </span>
          <Switch checked={autoPoll} onCheckedChange={(v) => onToggleAutoPoll(Boolean(v))} />
        </div>
      )}
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        title={workflowT("workflows.text.refresh_telemetry", { defaultValue: "Refresh telemetry" })}
        onClick={onRefresh}
      >
        <RefreshCwIcon className="size-3.5" />
      </Button>
      {onOpenDefinition && (
        <Button type="button" variant="outline" size="sm" onClick={onOpenDefinition}>
          <PencilRulerIcon className="size-3.5" />
          <span className="hidden xl:inline">
            {workflowT("workflows.text.studio", { defaultValue: "Studio" })}
          </span>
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
          <span className="hidden xl:inline">
            {workflowT("workflows.text.cancel", { defaultValue: "Cancel" })}
          </span>
        </Button>
      )}
      <Button
        type="button"
        variant="outline"
        size="icon-sm"
        title={workflowT("workflows.text.export_instance_json", {
          defaultValue: "Export instance JSON",
        })}
        onClick={onExport}
      >
        <DownloadIcon className="size-3.5" />
      </Button>
      {!isMobile && onToggleInspector && (
        <Button
          type="button"
          variant={showInspector ? "secondary" : "ghost"}
          size="icon-sm"
          title={workflowT("workflows.text.toggle_execution_details", {
            defaultValue: "Toggle Execution Details",
          })}
          onClick={onToggleInspector}
        >
          <PanelRightIcon className="size-4" />
        </Button>
      )}
    </div>
  )
}

export function InstanceExecutionTopBar(props: Readonly<InstanceExecutionTopBarProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const {
    instance,
    workflowName,
    summary,
    subflowPath,
    activeKind,
    isMobile,
    autoPoll,
    showJournal,
    showInspector,
    isDataTabActive,
    onBack,
    onNavigateSubflow,
    onFocusActive,
    onToggleAutoPoll,
    onRefresh,
    onOpenDefinition,
    onCancel,
    onExport,
    onToggleJournal,
    onToggleInspector,
    onToggleData,
  } = props

  const duration = computeInstanceDurationMs(instance.createdAt, instance.finishedAt)
  const incidents = toSafeNumber(instance.incidentCount, 0)
  const title = instance.name || workflowName || "Workflow Execution"
  const inSubflow = subflowPath.length > 0

  return (
    <header className="flex shrink-0 items-center justify-between gap-2 border-b bg-background px-3 py-2 md:px-4">
      <div className="flex min-w-0 flex-1 items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          title={workflowT(
            inSubflow ? "workflows.text.back_parent" : "workflows.text.back_running"
          )}
          onClick={() => (inSubflow ? onNavigateSubflow(subflowPath.length - 2) : onBack())}
        >
          <ArrowLeftIcon className="size-4" />
        </Button>
        {!isMobile && onToggleJournal && (
          <Button
            type="button"
            variant={showJournal ? "secondary" : "ghost"}
            size="icon-sm"
            title={workflowT("workflows.text.toggle_execution_story", {
              defaultValue: "Toggle Execution Story",
            })}
            onClick={onToggleJournal}
          >
            <PanelLeftIcon className="size-4" />
          </Button>
        )}
        <InlineTitleOrBreadcrumb
          title={title}
          version={instance.version}
          instanceId={instance.id}
          duration={duration}
          subflowPath={subflowPath}
          activeKind={activeKind}
          onNavigateSubflow={onNavigateSubflow}
        />
        <div className="shrink-0" title={summary.subtext}>
          <InspectStatusPill status={summary.status} compact />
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
        isDataTabActive={isDataTabActive}
        summary={summary}
        onFocusActive={onFocusActive}
        onToggleAutoPoll={onToggleAutoPoll}
        onRefresh={onRefresh}
        onOpenDefinition={onOpenDefinition}
        onCancel={onCancel}
        onExport={onExport}
        onToggleInspector={onToggleInspector}
        onToggleData={onToggleData}
      />
    </header>
  )
}
