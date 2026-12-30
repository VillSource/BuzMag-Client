import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { WorkflowFlowCanvas } from "@/components/workflows/canvas/workflow-flow-canvas"
import { WorkflowInspectCanvasOverlays } from "@/components/workflows/canvas/workflow-inspect-overlays"
import { InstanceExecutionStory } from "@/components/workflows/running/instance-execution-story"
import { InstanceLinearJourneyView } from "@/components/workflows/running/instance-linear-journey-view"
import {
  InstanceInspectorContent,
  type InspectorPanelTab,
} from "@/components/workflows/running/instance-mobile-overlays"
import type { useWorkflowInstanceExecutionViewer } from "@/hooks/use-workflow-instances"
import { buildSubflowCanvasKey } from "@/lib/workflows/elsa-subworkflow"
import type { ExecutionStoryMilestone } from "@/lib/workflows/workflow-types"

type ViewerState = ReturnType<typeof useWorkflowInstanceExecutionViewer>

function InstanceCenterStage({
  viewer,
  focusNodeId,
  focusKey,
  onSelectMilestone,
  onSelectCanvasNode,
  onSelectCanvasEdge,
}: Readonly<{
  viewer: ViewerState
  focusNodeId: string | null
  focusKey: number
  onSelectMilestone: (milestone: ExecutionStoryMilestone) => void
  onSelectCanvasNode: (nodeId: string | null) => void
  onSelectCanvasEdge: (edgeId: string | null) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (viewer.viewMode === "journey") {
    return (
      <InstanceLinearJourneyView
        milestones={viewer.story}
        summary={viewer.summary}
        viewMode={viewer.viewMode}
        selectedNodeId={viewer.selectedNodeId}
        selectedEdgeId={viewer.selectedEdgeId}
        onChangeViewMode={viewer.setViewMode}
        onSelectMilestone={onSelectMilestone}
        onSelectEdge={(edgeId) => onSelectCanvasEdge(edgeId)}
      />
    )
  }

  const canvasKey = `${buildSubflowCanvasKey(viewer.instance?.id ?? "instance", viewer.subflowPath)}::${viewer.viewMode}`
  const canvasEdges = viewer.displayGraph.edges.map((edge) =>
    edge.data?.isSequenceLink
      ? edge
      : { ...edge, data: { ...edge.data, onSelectEdge: onSelectCanvasEdge } }
  )

  return (
    <WorkflowFlowCanvas
      nodes={viewer.displayGraph.nodes}
      edges={canvasEdges}
      canvasKey={canvasKey}
      workflowKind={viewer.displayGraph.kind}
      readOnly
      focusNodeId={focusNodeId}
      focusKey={focusKey}
      layoutDirection={viewer.displayGraph.layoutDirection}
      onChangeLayoutDirection={viewer.setLayoutDirection}
      emptyTitle={workflowT("workflows.text.no_visual_activities_on_this_definition_version", {
        defaultValue: "No visual activities on this definition version",
      })}
      emptyDescription={workflowT(
        "workflows.text.use_the_execution_story_and_summary_panels_to_inspect_step_logs",
        { defaultValue: "Use the Execution Story and Summary panels to inspect step logs." }
      )}
      canvasOverlay={
        <WorkflowInspectCanvasOverlays
          viewMode={viewer.viewMode}
          onChangeViewMode={viewer.setViewMode}
        />
      }
      onSelectNode={onSelectCanvasNode}
      onSelectEdge={onSelectCanvasEdge}
    />
  )
}

export function InstanceDesktopSplitBody({
  viewer,
  showJournal,
  showInspector,
  inspectorTab,
  onChangeInspectorTab,
  focusNodeId,
  focusKey,
  onSelectMilestone,
  onSelectJournalStep,
  onSelectCanvasNode,
  onSelectCanvasEdge,
  onCloseInspector,
}: Readonly<{
  viewer: ViewerState
  showJournal: boolean
  showInspector: boolean
  inspectorTab: InspectorPanelTab
  onChangeInspectorTab: (tab: InspectorPanelTab) => void
  focusNodeId: string | null
  focusKey: number
  onSelectMilestone: (milestone: ExecutionStoryMilestone) => void
  onSelectJournalStep: (activityId: string) => void
  onSelectCanvasNode: (nodeId: string | null) => void
  onSelectCanvasEdge: (edgeId: string | null) => void
  onCloseInspector: () => void
}>) {
  if (!viewer.instance) return null

  return (
    <>
      {!viewer.isMobile && showJournal && (
        <aside className="flex w-[296px] shrink-0 flex-col border-r">
          <InstanceExecutionStory
            milestones={viewer.story}
            rawJournal={viewer.journal}
            selectedNodeId={viewer.selectedNodeId}
            selectedEdgeId={viewer.selectedEdgeId}
            onSelectMilestone={onSelectMilestone}
            onSelectRawActivity={onSelectJournalStep}
            onHoverTarget={viewer.setHoverTarget}
          />
        </aside>
      )}

      <InstanceCenterStage
        viewer={viewer}
        focusNodeId={focusNodeId}
        focusKey={focusKey}
        onSelectMilestone={onSelectMilestone}
        onSelectCanvasNode={onSelectCanvasNode}
        onSelectCanvasEdge={onSelectCanvasEdge}
      />

      {!viewer.isMobile && showInspector && (
        <aside className="flex w-[360px] shrink-0 flex-col border-l">
          <InstanceInspectorContent
            viewer={viewer}
            activeTab={inspectorTab}
            onChangeTab={onChangeInspectorTab}
            onSelectEdge={(edgeId) => onSelectCanvasEdge(edgeId)}
            onClose={onCloseInspector}
          />
        </aside>
      )}
    </>
  )
}
