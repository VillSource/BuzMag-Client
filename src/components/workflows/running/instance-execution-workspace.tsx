import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { ReactFlowProvider } from "@xyflow/react"
import { InstanceDesktopSplitBody } from "@/components/workflows/running/instance-desktop-body"
import { InstanceExecutionTopBar } from "@/components/workflows/running/instance-execution-top-bar"
import { InstanceLiveIdleGuard } from "@/components/workflows/running/instance-live-idle-dialog"
import {
  InstanceMobileExecutionOverlays,
  type InspectorPanelTab,
} from "@/components/workflows/running/instance-mobile-overlays"
import { InstanceStatusJourneyBar } from "@/components/workflows/running/instance-status-journey-bar"
import {
  WorkflowCanvasSkeleton,
  WorkflowErrorState,
} from "@/components/workflows/shared/workflow-list-primitives"
import {
  useWorkflowInstanceExecutionViewer,
  useWorkflowInstanceMutations,
} from "@/hooks/use-workflow-instances"
import { locateActivityInWorkflowTree } from "@/lib/workflows/elsa-subworkflow-locate"
import type { ExecutionStoryMilestone } from "@/lib/workflows/workflow-types"

type ViewerState = ReturnType<typeof useWorkflowInstanceExecutionViewer>

function useInstanceFocusState() {
  const [manualFocus, setManualFocus] = React.useState<{ id: string; key: number } | null>(null)
  const focusStep = (activityId: string) =>
    setManualFocus((prev) => ({ id: activityId, key: (prev?.key ?? 0) + 1 }))
  const clearFocus = () => setManualFocus(null)
  return {
    focusNodeId: manualFocus?.id ?? null,
    focusKey: manualFocus?.key ?? 0,
    focusStep,
    clearFocus,
  }
}

function applyJournalSelection(
  viewer: ViewerState,
  activityId: string,
  focusStep: (id: string) => void,
  openInspector: () => void
) {
  const located = locateActivityInWorkflowTree(viewer.definition?.root, activityId)
  if (!located) {
    viewer.setSelectedNodeId(activityId)
    focusStep(activityId)
    openInspector()
    return
  }
  viewer.setSubflowPath(located.path)
  if (located.edgeId) {
    viewer.setSelectedEdgeId(located.edgeId)
    openInspector()
    return
  }
  viewer.setSelectedNodeId(located.nodeId)
  focusStep(located.nodeId)
  openInspector()
}

function createWorkspaceSelectionHandlers(options: {
  viewer: ViewerState
  focusStep: (id: string) => void
  clearFocus: () => void
  openInspector: () => void
  closeMobileJournal: () => void
}) {
  const { viewer, focusStep, clearFocus, openInspector, closeMobileJournal } = options

  const selectStep = (activityId: string) => {
    applyJournalSelection(viewer, activityId, focusStep, openInspector)
    if (viewer.isMobile) closeMobileJournal()
  }

  const selectMilestone = (milestone: ExecutionStoryMilestone) => {
    if (milestone.edgeId) {
      viewer.setSelectedEdgeId(milestone.edgeId)
      if (milestone.nodeId) focusStep(milestone.nodeId)
      openInspector()
    } else if (milestone.nodeId) {
      viewer.setSelectedNodeId(milestone.nodeId)
      focusStep(milestone.nodeId)
      openInspector()
    }
    if (viewer.isMobile) closeMobileJournal()
  }

  const focusActive = () => {
    const targetId = viewer.summary.faultedNodeId ?? viewer.summary.currentNodeId
    if (!targetId) return
    if (viewer.viewMode === "journey") viewer.setViewMode("map")
    viewer.setSelectedNodeId(targetId)
    focusStep(targetId)
    openInspector()
  }

  const navigateSubflow = (targetIndex: number) => {
    clearFocus()
    viewer.navigateToSubflow(targetIndex)
  }

  return { selectStep, selectMilestone, focusActive, navigateSubflow }
}

function useWorkspacePanels(isMobile: boolean) {
  const [showJournal, setShowJournal] = React.useState(true)
  const [showInspector, setShowInspector] = React.useState(false)
  const [inspectorTab, setInspectorTab] = React.useState<InspectorPanelTab>("details")
  const [mobileJournalOpen, setMobileJournalOpen] = React.useState(false)
  const [mobileInspectorOpen, setMobileInspectorOpen] = React.useState(false)

  const openInspector = () => {
    setInspectorTab("details")
    if (isMobile) setMobileInspectorOpen(true)
    else setShowInspector(true)
  }
  const toggleDataPanel = () => {
    if (showInspector && inspectorTab === "data") {
      setShowInspector(false)
      return
    }
    setInspectorTab("data")
    setShowInspector(true)
  }

  return {
    showJournal,
    setShowJournal,
    showInspector,
    setShowInspector,
    inspectorTab,
    setInspectorTab,
    mobileJournalOpen,
    setMobileJournalOpen,
    mobileInspectorOpen,
    setMobileInspectorOpen,
    openInspector,
    toggleDataPanel,
  }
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

  if (viewer.isLoading)
    return (
      <WorkflowCanvasSkeleton
        label={workflowT("workflows.text.loading_workflow_instance", {
          defaultValue: "Loading workflow instance...",
        })}
      />
    )
  if (viewer.isError || !viewer.instance) {
    return (
      <WorkflowErrorState
        title={workflowT("workflows.text.workflow_instance_not_found", {
          defaultValue: "Workflow instance not found",
        })}
        description={`Could not load execution instance "${instanceId}".`}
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
