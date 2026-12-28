import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import {
  buildHydratedKey,
  mergeSavedDraftModel,
  parseRawWorkflowJson,
} from "@/hooks/use-workflow-auto-save"
import type { useWorkflowDefinitionMutations } from "@/hooks/use-workflow-definitions"
import { scheduleElkHydration } from "@/hooks/use-workflow-elk-layout"
import type { useWorkflowStudioGraph } from "@/hooks/use-workflow-studio-graph"
import type { useWorkflowStudioHistory } from "@/hooks/use-workflow-studio-history"
import { parseWorkflowDefinitionModel } from "@/lib/workflows/elsa-api-parsers"
import {
  buildSerializedModelWithPath,
  type SubflowPathSegment,
} from "@/lib/workflows/elsa-subworkflow"

export interface StudioSerializationOptions {
  definitionId: string
  draftModel: LinkedWorkflowDefinitionModel | null
  setDraftModel: React.Dispatch<React.SetStateAction<LinkedWorkflowDefinitionModel | null>>
  subflowPath: SubflowPathSegment[]
  descriptorMap: Map<string, ActivityDescriptor>
  graphState: ReturnType<typeof useWorkflowStudioGraph>
  history: ReturnType<typeof useWorkflowStudioHistory>
  mutations: ReturnType<typeof useWorkflowDefinitionMutations>
  hydratedKeyRef: React.RefObject<string>
  resetSubflowPath: () => void
}

function applyParsedGraphToCanvas(
  res: NonNullable<ReturnType<typeof parseRawWorkflowJson>>,
  graphState: ReturnType<typeof useWorkflowStudioGraph>
) {
  graphState.setNodes(res.nextGraph.nodes)
  graphState.setEdges(graphState.attachEdgeCallbacks(res.nextGraph.edges))
  graphState.setActiveKind(res.nextGraph.kind)
  graphState.setIsEditableFlowchart(res.nextGraph.isEditableFlowchart)
  graphState.setLayoutDirection(res.nextGraph.layoutDirection)
  graphState.setSelectedNodeId(null)
  graphState.setSelectedEdgeId(null)
  scheduleElkHydration({
    parsed: res.nextGraph,
    setNodes: graphState.setNodes,
    setEdges: graphState.setEdges,
    attachEdgeCallbacks: graphState.attachEdgeCallbacks,
    onLayoutComplete: graphState.bumpElkLayoutTick,
  })
}

export function useStudioSerializationActions(options: StudioSerializationOptions) {
  const {
    definitionId,
    draftModel,
    setDraftModel,
    subflowPath,
    descriptorMap,
    graphState,
    history,
    mutations,
    hydratedKeyRef,
    resetSubflowPath,
  } = options
  const queryClient = useQueryClient()

  const syncSavedModelCache = React.useCallback(
    (nextModel: LinkedWorkflowDefinitionModel) => {
      hydratedKeyRef.current = buildHydratedKey(nextModel)
      queryClient.setQueryData(
        ["elsa-workflow-definition-detail", definitionId, "Latest"],
        nextModel
      )
    },
    [definitionId, hydratedKeyRef, queryClient]
  )

  const buildSerializedModel = React.useCallback(
    () =>
      draftModel
        ? buildSerializedModelWithPath({
            definition: draftModel,
            path: subflowPath,
            nodes: graphState.nodes,
            edges: graphState.edges,
            viewport: graphState.viewport,
            layoutDirection: graphState.layoutDirection,
          })
        : null,
    [
      draftModel,
      graphState.edges,
      graphState.layoutDirection,
      graphState.nodes,
      graphState.viewport,
      subflowPath,
    ]
  )

  const applyRawJsonToCanvas = React.useCallback(
    (jsonText: string) => {
      const res = parseRawWorkflowJson(jsonText, descriptorMap)
      if (!res) return false
      history.recordSnapshot({ nodes: graphState.rawNodes, edges: graphState.edges })
      setDraftModel((prev) => ({ ...prev, ...res.parsed }))
      resetSubflowPath()
      applyParsedGraphToCanvas(res, graphState)
      return true
    },
    [descriptorMap, graphState, history, resetSubflowPath, setDraftModel]
  )

  const saveDraftForTick = React.useCallback(
    async (savedTick: number) => {
      const model = buildSerializedModel()
      if (!model) return
      const saved = await mutations.saveDefinition({ model, publish: false })
      const nextModel = parseWorkflowDefinitionModel(saved)
      if (nextModel) {
        syncSavedModelCache(nextModel)
        setDraftModel((prev) =>
          mergeSavedDraftModel(prev, nextModel, history.changeTickRef.current === savedTick)
        )
      }
      history.markSaved(savedTick)
    },
    [buildSerializedModel, history, mutations, setDraftModel, syncSavedModelCache]
  )

  const handleSave = React.useCallback(
    async (publish: boolean) => {
      const model = buildSerializedModel()
      if (!model) return
      const saveTick = history.changeTickRef.current
      const saved = await mutations.saveDefinition({ model, publish })
      const nextModel = (parseWorkflowDefinitionModel(saved) ?? {
        ...draftModel,
        ...model,
        isPublished: publish ? true : draftModel?.isPublished,
      }) as LinkedWorkflowDefinitionModel
      syncSavedModelCache(nextModel)
      setDraftModel(nextModel)
      history.markSaved(saveTick)
    },
    [buildSerializedModel, draftModel, history, mutations, setDraftModel, syncSavedModelCache]
  )

  return { buildSerializedModel, applyRawJsonToCanvas, saveDraftForTick, handleSave }
}
