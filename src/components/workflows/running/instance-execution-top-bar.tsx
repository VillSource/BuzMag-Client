import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { AlertTriangleIcon, ArrowLeftIcon, PanelLeftIcon } from "lucide-react"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { InspectStatusPill } from "@/components/workflows/canvas/elsa-inspect-node-parts"
import { InlineTitleOrBreadcrumb } from "@/components/workflows/running/instance-execution-breadcrumb"
import { InstanceTopRightControls } from "@/components/workflows/running/instance-execution-top-bar-controls"
import { toSafeNumber } from "@/lib/workflows/elsa-api-parsers"
import { computeInstanceDurationMs } from "@/lib/workflows/elsa-instance-parsers"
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
  const title =
    instance.name || workflowName || workflowT("workflowsUi.running.execution.defaultTitle")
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
