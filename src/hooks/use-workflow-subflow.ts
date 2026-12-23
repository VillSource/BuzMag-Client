import * as React from "react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import { scheduleElkHydration } from "@/hooks/use-workflow-elk-layout"
import type { useWorkflowStudioGraph } from "@/hooks/use-workflow-studio-graph"
import type { useWorkflowStudioHistory } from "@/hooks/use-workflow-studio-history"
import { deserializeDefinitionToFlow } from "@/lib/workflows/elsa-flowchart-codec"
import {
  buildSerializedModelWithPath,
  readContainerAtPath,
  type SubflowPathSegment,
} from "@/lib/workflows/elsa-subworkflow"
import type { StudioInspectorTab } from "@/lib/workflows/workflow-types"

function hydrateSubflowLevel(options: {
  nextModel: LinkedWorkflowDefinitionModel
  nextPath: SubflowPathSegment[]
  descriptorMap: Map<string, ActivityDescriptor>
  graphState: ReturnType<typeof useWorkflowStudioGraph>
  history: ReturnType<typeof useWorkflowStudioHistory>
  setInspectorTab: (tab: StudioInspectorTab) => void
}) {
  const {
    nextModel,
    nextPath,
    descriptorMap,
    graphState,
    history,
    setInspectorTab,
  } = options
  const targetRoot =
    nextPath.length === 0
      ? nextModel.root
      : readContainerAtPath(nextModel.root, nextPath)
  const parsed = deserializeDefinitionToFlow({
    definition: {
      ...nextModel,
      root: targetRoot as LinkedWorkflowDefinitionModel["root"],
    },
    descriptorMap,
  })
  graphState.setNodes(parsed.nodes)
  graphState.setEdges(graphState.attachEdgeCallbacks(parsed.edges))
  graphState.setViewport(parsed.viewport)
  graphState.setIsEditableFlowchart(parsed.isEditableFlowchart)
  graphState.setLayoutDirection(parsed.layoutDirection)
  graphState.setSelectedNodeId(null)
  setInspectorTab("properties")
  history.clearStacks()
  scheduleElkHydration({
    parsed,
    setNodes: graphState.setNodes,
    setEdges: graphState.setEdges,
    attachEdgeCallbacks: graphState.attachEdgeCallbacks,
  })
}

export function useWorkflowSubflowNavigation(options: {
  draftModel: LinkedWorkflowDefinitionModel | null
  setDraftModel: React.Dispatch<
    React.SetStateAction<LinkedWorkflowDefinitionModel | null>
  >
  descriptorMap: Map<string, ActivityDescriptor>
  graphState: ReturnType<typeof useWorkflowStudioGraph>
  history: ReturnType<typeof useWorkflowStudioHistory>
  setInspectorTab: (tab: StudioInspectorTab) => void
}) {
  const {
    draftModel,
    setDraftModel,
    descriptorMap,
    graphState,
    history,
    setInspectorTab,
  } = options
  const [subflowPath, setSubflowPath] = React.useState<SubflowPathSegment[]>([])

  const transitionToPath = React.useCallback(
    (nextPath: SubflowPathSegment[]) => {
      if (!draftModel) return
      const committed = buildSerializedModelWithPath({
        definition: draftModel,
        path: subflowPath,
        nodes: graphState.nodes,
        edges: graphState.edges,
        viewport: graphState.viewport,
        layoutDirection: graphState.layoutDirection,
      })
      const nextModel: LinkedWorkflowDefinitionModel = {
        ...draftModel,
        ...committed,
      }
      setDraftModel(nextModel)
      setSubflowPath(nextPath)
      hydrateSubflowLevel({
        nextModel,
        nextPath,
        descriptorMap,
        graphState,
        history,
        setInspectorTab,
      })
    },
    [
      descriptorMap,
      draftModel,
      graphState,
      history,
      setDraftModel,
      setInspectorTab,
      subflowPath,
    ]
  )

  const openSubflow = React.useCallback(
    (segment: SubflowPathSegment) => {
      transitionToPath([...subflowPath, segment])
    },
    [subflowPath, transitionToPath]
  )

  const navigateToSubflow = React.useCallback(
    (targetIndex: number) => {
      if (targetIndex < 0) {
        transitionToPath([])
        return
      }
      transitionToPath(subflowPath.slice(0, targetIndex + 1))
    },
    [subflowPath, transitionToPath]
  )

  const resetSubflowPath = React.useCallback(() => setSubflowPath([]), [])

  return {
    subflowPath,
    openSubflow,
    navigateToSubflow,
    resetSubflowPath,
  }
}
