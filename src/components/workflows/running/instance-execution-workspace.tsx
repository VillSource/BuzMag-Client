import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { ReactFlowProvider } from "@xyflow/react"
import { WorkflowFlowCanvas } from "@/components/workflows/canvas/workflow-flow-canvas"
import { InstanceExecutionTopBar } from "@/components/workflows/running/instance-execution-top-bar"
import { InstanceJournalTimeline } from "@/components/workflows/running/instance-journal-timeline"
import { InstanceLiveIdleGuard } from "@/components/workflows/running/instance-live-idle-dialog"
import {
  InstanceInspectorContent,
  InstanceMobileExecutionOverlays,
} from "@/components/workflows/running/instance-mobile-overlays"
import { InstanceStateTrackerBar } from "@/components/workflows/running/instance-state-tracker-bar"
import {
  WorkflowCanvasSkeleton,
  WorkflowErrorState,
} from "@/components/workflows/shared/workflow-list-primitives"
import { StudioSubflowBreadcrumb } from "@/components/workflows/studio/studio-subflow-breadcrumb"
import {
  useWorkflowInstanceExecutionViewer,
  useWorkflowInstanceMutations,
} from "@/hooks/use-workflow-instances"
import { locateActivityInWorkflowTree } from "@/lib/workflows/elsa-subworkflow-locate"

import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"

type ViewerState = ReturnType<typeof useWorkflowInstanceExecutionViewer>

function findCurrentStateNodeId(nodes: ElsaCanvasNode[]): string | null {
  const running = nodes.find((n) => n.data.execution?.status === "Running")
  if (running) return running.id
  return nodes.find((n) => n.data.execution?.status === "Faulted")?.id ?? null
}

function useInstanceFocusState(kind: string, nodes: ElsaCanvasNode[]) {
  const [manualFocus, setManualFocus] = React.useState<{ id: string; key: number } | null>(null)
  const autoFocusId = React.useMemo(
    () => (kind === "statemachine" ? findCurrentStateNodeId(nodes) : null),
    [kind, nodes]
  )
  const focusStep = (activityId: string) =>
    setManualFocus((prev) => ({ id: activityId, key: (prev?.key ?? 0) + 1 }))
  return {
    focusNodeId: manualFocus?.id ?? autoFocusId,
    focusKey: manualFocus?.key ?? 0,
    focusStep,
  }
}

function InstanceDesktopSplitBody({
  viewer,
  showJournal,
  showInspector,
  focusNodeId,
  focusKey,
  onSelectJournalStep,
  onSelectCanvasNode,
  onSelectCanvasEdge,
}: {
  viewer: ViewerState
  showJournal: boolean
  showInspector: boolean
  focusNodeId: string | null
  focusKey: number
  onSelectJournalStep: (activityId: string) => void
  onSelectCanvasNode: (nodeId: string | null) => void
  onSelectCanvasEdge: (edgeId: string | null) => void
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
        workflowKind={viewer.graph.kind}
        readOnly
        focusNodeId={focusNodeId}
        focusKey={focusKey}
        layoutDirection={viewer.graph.layoutDirection}
        onChangeLayoutDirection={viewer.setLayoutDirection}
        emptyTitle="No visual activities on this definition version"
        emptyDescription="Use the Execution Journal and Variables panels to inspect step logs."
        onSelectNode={onSelectCanvasNode}
        onSelectEdge={onSelectCanvasEdge}
      />

      {!viewer.isMobile && showInspector && (
        <aside className="flex w-[360px] shrink-0 flex-col border-l">
          <InstanceInspectorContent viewer={viewer} />
        </aside>
      )}
    </>
  )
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
  const focus = useInstanceFocusState(viewer.graph.kind, viewer.graph.nodes)

  if (viewer.isLoading) {
    return <WorkflowCanvasSkeleton label="Loading workflow instance..." />
  }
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
    ? () => void navigate({ to: "/workflows/definitions/$definitionId", params: { definitionId: defId } })
    : undefined

  const openInspector = () =>
    viewer.isMobile ? setMobileInspectorOpen(true) : setShowInspector(true)

  const handleSelectStep = (activityId: string) => {
    applyJournalSelection(viewer, activityId, focus.focusStep, openInspector)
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
          activeKind={viewer.graph.kind}
          onNavigate={viewer.navigateToSubflow}
        />

        <InstanceStateTrackerBar
          kind={viewer.graph.kind}
          nodes={viewer.graph.nodes}
          selectedNodeId={viewer.selectedNodeId}
          onSelectState={handleSelectStep}
        />

        <div className="relative flex min-h-0 flex-1 overflow-hidden">
          <InstanceDesktopSplitBody
            viewer={viewer}
            showJournal={showJournal}
            showInspector={showInspector}
            focusNodeId={focus.focusNodeId}
            focusKey={focus.focusKey}
            onSelectJournalStep={handleSelectStep}
            onSelectCanvasNode={(id) => { viewer.setSelectedNodeId(id); if (id) openInspector() }}
            onSelectCanvasEdge={(id) => { viewer.setSelectedEdgeId(id); if (id) openInspector() }}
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

      <InstanceLiveIdleGuard autoPoll={viewer.autoPoll} status={instance.status} onPause={() => viewer.setAutoPoll(false)} onResume={() => { viewer.setAutoPoll(true); viewer.refreshAll() }} />
    </ReactFlowProvider>
  )
}
