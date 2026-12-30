import * as React from "react"
import type { InspectorPanelTab } from "@/components/workflows/running/instance-mobile-overlays"
import type { useWorkflowInstanceExecutionViewer } from "@/hooks/use-workflow-instances"
import { locateActivityInWorkflowTree } from "@/lib/workflows/elsa-subworkflow-locate"
import type { ExecutionStoryMilestone } from "@/lib/workflows/workflow-types"

export type ExecutionViewerState = ReturnType<typeof useWorkflowInstanceExecutionViewer>

export function useInstanceFocusState() {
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
  viewer: ExecutionViewerState,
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

export function createWorkspaceSelectionHandlers(options: {
  viewer: ExecutionViewerState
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

export function useWorkspacePanels(isMobile: boolean) {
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
