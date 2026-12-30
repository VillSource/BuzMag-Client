import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { useNavigate } from "@tanstack/react-router"
import { ReactFlowProvider } from "@xyflow/react"
import { InstanceDesktopSplitBody } from "@/components/workflows/running/instance-desktop-body"
import { InstanceExecutionTopBar } from "@/components/workflows/running/instance-execution-top-bar"
import {
  createWorkspaceSelectionHandlers,
  type ExecutionViewerState,
  useInstanceFocusState,
  useWorkspacePanels,
} from "@/components/workflows/running/instance-execution-workspace-hooks"
import { InstanceLiveIdleGuard } from "@/components/workflows/running/instance-live-idle-dialog"
import { InstanceMobileExecutionOverlays } from "@/components/workflows/running/instance-mobile-overlays"
import { InstanceStatusJourneyBar } from "@/components/workflows/running/instance-status-journey-bar"
import {
  WorkflowCanvasSkeleton,
  WorkflowErrorState,
} from "@/components/workflows/shared/workflow-list-primitives"
import {
  useWorkflowInstanceExecutionViewer,
  useWorkflowInstanceMutations,
} from "@/hooks/use-workflow-instances"

type PanelsState = ReturnType<typeof useWorkspacePanels>
type FocusState = ReturnType<typeof useInstanceFocusState>
type SelectionHandlers = ReturnType<typeof createWorkspaceSelectionHandlers>

function InstanceWorkspaceMainStage({
  viewer,
  panels,
  focus,
  handlers,
}: Readonly<{
  viewer: ExecutionViewerState
  panels: PanelsState
  focus: FocusState
  handlers: SelectionHandlers
}>) {
  return (
    <div className="relative flex min-h-0 flex-1 overflow-hidden">
      <InstanceDesktopSplitBody
        viewer={viewer}
        showJournal={panels.showJournal}
        showInspector={panels.showInspector}
        inspectorTab={panels.inspectorTab}
        onChangeInspectorTab={panels.setInspectorTab}
        focusNodeId={focus.focusNodeId}
        focusKey={focus.focusKey}
        onSelectMilestone={handlers.selectMilestone}
        onSelectJournalStep={handlers.selectStep}
        onSelectCanvasNode={(id) => {
          viewer.setSelectedNodeId(id)
          if (id) panels.openInspector()
        }}
        onSelectCanvasEdge={(id) => {
          viewer.setSelectedEdgeId(id)
          if (id) panels.openInspector()
        }}
        onCloseInspector={() => panels.setShowInspector(false)}
      />
      {viewer.isMobile && (
        <InstanceMobileExecutionOverlays
          viewer={viewer}
          journalOpen={panels.mobileJournalOpen}
          inspectorOpen={panels.mobileInspectorOpen}
          inspectorTab={panels.inspectorTab}
          onJournalOpenChange={panels.setMobileJournalOpen}
          onInspectorOpenChange={panels.setMobileInspectorOpen}
          onChangeInspectorTab={panels.setInspectorTab}
          onSelectMilestone={handlers.selectMilestone}
          onSelectStep={handlers.selectStep}
          onSelectEdge={(edgeId) => {
            viewer.setSelectedEdgeId(edgeId)
            panels.openInspector()
          }}
        />
      )}
    </div>
  )
}

export function WorkflowInstanceExecutionWorkspace({
  instanceId,
}: Readonly<{ instanceId: string }>) {
  const { t: workflowT } = useWorkflowTranslation()
  const navigate = useNavigate()
  const viewer = useWorkflowInstanceExecutionViewer(instanceId)
  const mutations = useWorkflowInstanceMutations()
  const panels = useWorkspacePanels(viewer.isMobile)
  const focus = useInstanceFocusState()

  if (viewer.isLoading) {
    return (
      <WorkflowCanvasSkeleton
        label={workflowT("workflows.text.loading_workflow_instance", {
          defaultValue: "Loading workflow instance...",
        })}
      />
    )
  }
  if (viewer.isError || !viewer.instance) {
    return (
      <WorkflowErrorState
        title={workflowT("workflows.text.workflow_instance_not_found", {
          defaultValue: "Workflow instance not found",
        })}
        description={workflowT("workflowsUi.running.execution.loadFailed", { instanceId })}
        onRetry={viewer.refreshAll}
      />
    )
  }

  const { instance, definition } = viewer
  const openDefinition = instance.definitionId
    ? () =>
        void navigate({
          to: "/workflows/definitions/$definitionId",
          params: { definitionId: instance.definitionId as string },
        })
    : undefined
  const handlers = createWorkspaceSelectionHandlers({
    viewer,
    focusStep: focus.focusStep,
    clearFocus: focus.clearFocus,
    openInspector: panels.openInspector,
    closeMobileJournal: () => panels.setMobileJournalOpen(false),
  })

  return (
    <ReactFlowProvider>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
        <InstanceExecutionTopBar
          instance={instance}
          workflowName={definition?.name}
          summary={viewer.summary}
          subflowPath={viewer.subflowPath}
          activeKind={viewer.graph.kind}
          isMobile={viewer.isMobile}
          autoPoll={viewer.autoPoll}
          showJournal={panels.showJournal}
          showInspector={panels.showInspector}
          isDataTabActive={panels.inspectorTab === "data"}
          onBack={() => void navigate({ to: "/workflows/running" })}
          onNavigateSubflow={handlers.navigateSubflow}
          onFocusActive={handlers.focusActive}
          onToggleAutoPoll={viewer.setAutoPoll}
          onRefresh={viewer.refreshAll}
          onOpenDefinition={openDefinition}
          onCancel={() => void mutations.cancelInstance(instanceId)}
          onExport={() => void mutations.exportInstance(instanceId)}
          onToggleJournal={() => panels.setShowJournal((v) => !v)}
          onToggleInspector={() => panels.setShowInspector((v) => !v)}
          onToggleData={panels.toggleDataPanel}
        />
        <InstanceStatusJourneyBar
          summary={viewer.summary}
          selectedNodeId={viewer.selectedNodeId}
          onSelectNode={(nodeId) => {
            viewer.setSelectedNodeId(nodeId)
            focus.focusStep(nodeId)
            panels.openInspector()
          }}
          onHoverTarget={viewer.setHoverTarget}
        />
        <InstanceWorkspaceMainStage
          viewer={viewer}
          panels={panels}
          focus={focus}
          handlers={handlers}
        />
      </div>
      <InstanceLiveIdleGuard
        autoPoll={viewer.autoPoll}
        status={instance.status}
        onPause={() => viewer.setAutoPoll(false)}
        onResume={() => {
          viewer.setAutoPoll(true)
          viewer.refreshAll()
        }}
      />
    </ReactFlowProvider>
  )
}
