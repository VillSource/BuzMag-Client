import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import {
  AlertTriangleIcon,
  BanIcon,
  BracesIcon,
  DownloadIcon,
  LocateFixedIcon,
  PanelRightIcon,
  PencilRulerIcon,
  RefreshCwIcon,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import type { WorkflowExecutionSummary } from "@/lib/workflows/workflow-types"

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
        {summary.visitedCount}/{summary.totalCount}{" "}
        {workflowT(`workflows.text.${summary.unitLabel}`)}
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

function LivePollToggle({
  isRunning,
  autoPoll,
  onToggleAutoPoll,
}: Readonly<{
  isRunning: boolean
  autoPoll: boolean
  onToggleAutoPoll: (enabled: boolean) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (!isRunning) return null
  return (
    <div className="hidden items-center gap-1.5 rounded-lg border bg-muted/30 px-2 py-1 text-xs md:flex">
      <span className="text-muted-foreground">
        {workflowT("workflows.text.live", { defaultValue: "Live" })}
      </span>
      <Switch checked={autoPoll} onCheckedChange={(v) => onToggleAutoPoll(Boolean(v))} />
    </div>
  )
}

export interface InstanceTopRightControlsProps {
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
}

export function InstanceTopRightControls(props: Readonly<InstanceTopRightControlsProps>) {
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
      <LivePollToggle
        isRunning={isRunning}
        autoPoll={autoPoll}
        onToggleAutoPoll={onToggleAutoPoll}
      />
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
