import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { ReactFlowProvider } from "@xyflow/react"
import { WorkflowFlowCanvas } from "@/components/workflows/canvas/workflow-flow-canvas"
import { InstanceExecutionTopBar } from "@/components/workflows/running/instance-execution-top-bar"
import { InstanceJournalTimeline } from "@/components/workflows/running/instance-journal-timeline"
import { InstanceMobileExecutionOverlays } from "@/components/workflows/running/instance-mobile-overlays"
import { InstanceNodeExecutionPanel } from "@/components/workflows/running/instance-node-execution-panel"
import {
  WorkflowErrorState,
  WorkflowListSkeleton,
} from "@/components/workflows/shared/workflow-list-primitives"
import { StudioSubflowBreadcrumb } from "@/components/workflows/studio/studio-subflow-breadcrumb"
import {
  useWorkflowInstanceExecutionViewer,
  useWorkflowInstanceMutations,
} from "@/hooks/use-workflow-instances"

type ViewerState = ReturnType<typeof useWorkflowInstanceExecutionViewer>

function InstanceDesktopSplitBody({
  viewer,
  showJournal,
  showInspector,
  focusNodeId,
  onSelectJournalStep,
  onSelectCanvasNode,
}: {
  viewer: ViewerState
  showJournal: boolean
  showInspector: boolean
  focusNodeId: string | null
  onSelectJournalStep: (activityId: string) => void
  onSelectCanvasNode: (nodeId: string | null) => void
}) {
  if (!viewer.instance) return null
  return (
    <>
      {!viewer.isMobile && showJournal && (
        <aside className="flex w-[296px] shrink-0 flex-col border-r">
          <InstanceJournalTimeline
            records={viewer.journal}
            selectedNodeId={viewer.selectedNodeId}
            onSelectActivityNode={onSelectJournalStep}
          />
        </aside>
      )}

      <WorkflowFlowCanvas
        nodes={viewer.graph.nodes}
        edges={viewer.graph.edges}
        readOnly
        focusNodeId={focusNodeId}
        layoutDirection={viewer.graph.layoutDirection}
        onChangeLayoutDirection={viewer.setLayoutDirection}
        emptyTitle="No visual activities on this definition version"
        emptyDescription="Use the Execution Journal and Variables panels to inspect step logs."
        onSelectNode={onSelectCanvasNode}
      />

      {!viewer.isMobile && showInspector && (
        <aside className="flex w-[360px] shrink-0 flex-col border-l">
          <InstanceNodeExecutionPanel
            instance={viewer.instance}
            selectedNode={viewer.selectedGraphNode}
            executions={viewer.nodeExecutions}
            variables={viewer.variables}
            isLoadingExecutions={viewer.isLoadingNodeExecutions}
            onOpenSubflow={viewer.openSubflow}
          />
        </aside>
      )}
    </>
  )
}

export function WorkflowInstanceExecutionWorkspace({
  instanceId,
}: {
  instanceId: string
}) {
  const navigate = useNavigate()
  const viewer = useWorkflowInstanceExecutionViewer(instanceId)
  const mutations = useWorkflowInstanceMutations()

  const [showJournal, setShowJournal] = React.useState(true)
  const [showInspector, setShowInspector] = React.useState(true)
  const [mobileJournalOpen, setMobileJournalOpen] = React.useState(false)
  const [mobileInspectorOpen, setMobileInspectorOpen] = React.useState(false)
  const [focusNodeId, setFocusNodeId] = React.useState<string | null>(null)

  if (viewer.isLoading) return <WorkflowListSkeleton rows={8} />
  if (viewer.isError || !viewer.instance) {
    return (
      <WorkflowErrorState
        title="Workflow instance not found"
        description={`Could not load execution instance "${instanceId}".`}
        onRetry={viewer.refreshAll}
      />
    )
  }

  const { instance, definition } = viewer
  const defId = instance.definitionId
  const openDefinition = defId
    ? () =>
        void navigate({
          to: "/workflows/definitions/$definitionId",
          params: { definitionId: defId },
        })
    : undefined

  const handleSelectStep = (activityId: string) => {
    viewer.setSelectedNodeId(activityId)
    setFocusNodeId(activityId)
    if (viewer.isMobile) setMobileJournalOpen(false)
  }

  return (
    <ReactFlowProvider>
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-background">
        <InstanceExecutionTopBar
          instance={instance}
          workflowName={definition?.name}
          isMobile={viewer.isMobile}
          autoPoll={viewer.autoPoll}
          showJournal={showJournal}
          showInspector={showInspector}
          onBack={() => void navigate({ to: "/workflows/running" })}
          onToggleAutoPoll={viewer.setAutoPoll}
          onRefresh={viewer.refreshAll}
          onOpenDefinition={openDefinition}
          onCancel={() => void mutations.cancelInstance(instanceId)}
          onExport={() => void mutations.exportInstance(instanceId)}
          onToggleJournal={() => setShowJournal((v) => !v)}
          onToggleInspector={() => setShowInspector((v) => !v)}
        />

        <StudioSubflowBreadcrumb
          rootLabel={definition?.name || instance.name || "Workflow"}
          path={viewer.subflowPath}
          onNavigate={viewer.navigateToSubflow}
        />

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <InstanceDesktopSplitBody
            viewer={viewer}
            showJournal={showJournal}
            showInspector={showInspector}
            focusNodeId={focusNodeId}
            onSelectJournalStep={handleSelectStep}
            onSelectCanvasNode={(nodeId) => {
              viewer.setSelectedNodeId(nodeId)
              setFocusNodeId(null)
              if (!nodeId) return
              if (viewer.isMobile) setMobileInspectorOpen(true)
              else setShowInspector(true)
            }}
          />

          {viewer.isMobile && (
            <InstanceMobileExecutionOverlays
              viewer={viewer}
              journalOpen={mobileJournalOpen}
              inspectorOpen={mobileInspectorOpen}
              onJournalOpenChange={setMobileJournalOpen}
              onInspectorOpenChange={setMobileInspectorOpen}
              onSelectStep={handleSelectStep}
            />
          )}
        </div>
      </div>
    </ReactFlowProvider>
  )
}
