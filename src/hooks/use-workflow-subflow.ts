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
  switchContainerKind,
  writeContainerAtPath,
} from "@/lib/workflows/elsa-subworkflow"
import type { StudioInspectorTab } from "@/lib/workflows/workflow-types"

interface HydrateParams {
  nextModel: LinkedWorkflowDefinitionModel
  nextPath: SubflowPathSegment[]
  descriptorMap: Map<string, ActivityDescriptor>
  graphState: ReturnType<typeof useWorkflowStudioGraph>
  history: ReturnType<typeof useWorkflowStudioHistory>
  setInspectorTab: (tab: StudioInspectorTab) => void
}

function hydrateSubflowLevel(options: HydrateParams) {
  const { nextModel, nextPath, descriptorMap, graphState, history, setInspectorTab } = options
  const targetRoot = nextPath.length === 0 ? nextModel.root : readContainerAtPath(nextModel.root, nextPath)
  const parsed = deserializeDefinitionToFlow({
    definition: { ...nextModel, root: targetRoot as LinkedWorkflowDefinitionModel["root"] },
    descriptorMap,
  })
  graphState.setNodes(parsed.nodes)
  graphState.setEdges(graphState.attachEdgeCallbacks(parsed.edges))
  graphState.setViewport(parsed.viewport)
  graphState.setActiveKind(parsed.kind)
  graphState.setIsEditableFlowchart(parsed.isEditableFlowchart)
  graphState.setLayoutDirection(parsed.layoutDirection)
  graphState.setSelectedNodeId(null)
  graphState.setSelectedEdgeId(null)
  graphState.seq.setInsertAfterNodeId(null)
  setInspectorTab("properties")
  history.clearStacks()
  scheduleElkHydration({
    parsed,
    setNodes: graphState.setNodes,
    setEdges: graphState.setEdges,
    attachEdgeCallbacks: graphState.attachEdgeCallbacks,
    onLayoutComplete: graphState.bumpElkLayoutTick,
  })
}

function commitCurrentLevel(
  draftModel: LinkedWorkflowDefinitionModel,
  subflowPath: SubflowPathSegment[],
  graphState: ReturnType<typeof useWorkflowStudioGraph>
): LinkedWorkflowDefinitionModel {
  const committed = buildSerializedModelWithPath({
    definition: draftModel,
    path: subflowPath,
    nodes: graphState.nodes,
    edges: graphState.edges,
    viewport: graphState.viewport,
    layoutDirection: graphState.layoutDirection,
  })
  return { ...draftModel, ...committed }
}

export function useWorkflowSubflowNavigation(options: {
  draftModel: LinkedWorkflowDefinitionModel | null
  setDraftModel: React.Dispatch<React.SetStateAction<LinkedWorkflowDefinitionModel | null>>
  descriptorMap: Map<string, ActivityDescriptor>
  graphState: ReturnType<typeof useWorkflowStudioGraph>
  history: ReturnType<typeof useWorkflowStudioHistory>
  setInspectorTab: (tab: StudioInspectorTab) => void
}) {
  const { draftModel, setDraftModel, descriptorMap, graphState, history, setInspectorTab } = options
  const [subflowPath, setSubflowPath] = React.useState<SubflowPathSegment[]>([])

  const transitionToPath = React.useCallback(
    (nextPath: SubflowPathSegment[]) => {
      if (!draftModel) return
      let nextModel = commitCurrentLevel(draftModel, subflowPath, graphState)
      const leaf = nextPath[nextPath.length - 1]
      if (leaf?.preferredContainerType) {
        const initialized = readContainerAtPath(nextModel.root, nextPath)
        if (initialized) {
          const nextRoot = writeContainerAtPath(nextModel.root, nextPath, initialized)
          nextModel = { ...nextModel, root: nextRoot as LinkedWorkflowDefinitionModel["root"] }
          history.markDirty()
        }
      }
      setDraftModel(nextModel)
      setSubflowPath(nextPath)
      hydrateSubflowLevel({ nextModel, nextPath, descriptorMap, graphState, history, setInspectorTab })
    },
    [descriptorMap, draftModel, graphState, history, setDraftModel, setInspectorTab, subflowPath]
  )

  const switchActiveSubflowKind = React.useCallback(
    (targetKind: "flowchart" | "sequence") => {
      if (!draftModel || subflowPath.length === 0) return
      const committed = commitCurrentLevel(draftModel, subflowPath, graphState)
      const current = readContainerAtPath(committed.root, subflowPath)
      if (!current) return
      const nextRoot = writeContainerAtPath(committed.root, subflowPath, switchContainerKind(current, targetKind))
      const nextModel = { ...committed, root: nextRoot as LinkedWorkflowDefinitionModel["root"] }
      setDraftModel(nextModel)
      hydrateSubflowLevel({ nextModel, nextPath: subflowPath, descriptorMap, graphState, history, setInspectorTab })
      history.markDirty()
    },
    [descriptorMap, draftModel, graphState, history, setDraftModel, setInspectorTab, subflowPath]
  )

  return {
    subflowPath,
    openSubflow: React.useCallback((seg: SubflowPathSegment) => transitionToPath([...subflowPath, seg]), [subflowPath, transitionToPath]),
    navigateToSubflow: React.useCallback((idx: number) => transitionToPath(idx < 0 ? [] : subflowPath.slice(0, idx + 1)), [subflowPath, transitionToPath]),
    switchActiveSubflowKind,
    resetSubflowPath: React.useCallback(() => setSubflowPath([]), []),
  }
}
