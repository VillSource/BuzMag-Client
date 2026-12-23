import * as React from "react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import {
  useImmersiveMobileShell,
  useShellChrome,
} from "@/components/shell/shell-chrome-context"
import { toast } from "@/components/ui/toast"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  type StudioAutoSaveStatus,
  useStudioDebouncedAutoSave,
} from "@/hooks/use-workflow-auto-save"
import { useWorkflowCatalog } from "@/hooks/use-workflow-catalog"
import {
  useWorkflowDefinitionDetail,
  useWorkflowDefinitionMutations,
  useWorkflowDefinitionVersions,
} from "@/hooks/use-workflow-definitions"
import { scheduleElkHydration } from "@/hooks/use-workflow-elk-layout"
import { useWorkflowStudioGraph } from "@/hooks/use-workflow-studio-graph"
import { useWorkflowStudioHistory } from "@/hooks/use-workflow-studio-history"
import { useWorkflowSubflowNavigation } from "@/hooks/use-workflow-subflow"
import { parseWorkflowDefinitionModel } from "@/lib/workflows/elsa-api-parsers"
import { deserializeDefinitionToFlow } from "@/lib/workflows/elsa-flowchart-codec"
import {
  buildSerializedModelWithPath,
  type SubflowPathSegment,
} from "@/lib/workflows/elsa-subworkflow"
import type { StudioInspectorTab } from "@/lib/workflows/workflow-types"

export type { StudioAutoSaveStatus }

export function useAutoCollapseSecondaryNav(isMobile: boolean) {
  const { isSecondaryNavCollapsed, setSecondaryNavCollapsed } = useShellChrome()
  const initialRef = React.useRef(isSecondaryNavCollapsed)

  React.useEffect(() => {
    if (isMobile) return
    const wasCollapsed = initialRef.current
    setSecondaryNavCollapsed(true)
    return () => setSecondaryNavCollapsed(wasCollapsed)
  }, [isMobile, setSecondaryNavCollapsed])
}

function useStudioInitialHydration(options: {
  model: LinkedWorkflowDefinitionModel | null | undefined
  catalog: ReturnType<typeof useWorkflowCatalog>
  graphState: ReturnType<typeof useWorkflowStudioGraph>
  history: ReturnType<typeof useWorkflowStudioHistory>
  hydratedKeyRef: React.MutableRefObject<string>
  setDraftModel: (model: LinkedWorkflowDefinitionModel) => void
  onHydrate?: () => void
}) {
  const { model, catalog, graphState, history, hydratedKeyRef, setDraftModel, onHydrate } = options

  React.useEffect(() => {
    if (!model || catalog.isLoadingCatalog) return
    const key = `${model.id ?? model.definitionId}:${model.version}:${catalog.descriptors.length}`
    if (hydratedKeyRef.current === key) return
    hydratedKeyRef.current = key

    const parsed = deserializeDefinitionToFlow({
      definition: model,
      descriptorMap: catalog.descriptorMap,
    })
    setDraftModel(model)
    graphState.setNodes(parsed.nodes)
    graphState.setEdges(graphState.attachEdgeCallbacks(parsed.edges))
    graphState.setViewport(parsed.viewport)
    graphState.setIsEditableFlowchart(parsed.isEditableFlowchart)
    graphState.setLayoutDirection(parsed.layoutDirection)
    onHydrate?.()
    history.resetClean()
    return scheduleElkHydration({
      parsed,
      setNodes: graphState.setNodes,
      setEdges: graphState.setEdges,
      attachEdgeCallbacks: graphState.attachEdgeCallbacks,
    })
  }, [catalog, graphState, history, hydratedKeyRef, model, onHydrate, setDraftModel])
}

function parseRawWorkflowJson(
  jsonText: string,
  descriptorMap: Map<string, ActivityDescriptor>
) {
  try {
    const parsed = JSON.parse(jsonText) as LinkedWorkflowDefinitionModel
    const nextGraph = deserializeDefinitionToFlow({ definition: parsed, descriptorMap })
    toast.add({ type: "success", title: "Applied JSON to canvas" })
    return { parsed, nextGraph }
  } catch (err) {
    toast.add({
      type: "error",
      title: "Invalid workflow JSON",
      description: err instanceof Error ? err.message : "Syntax error",
    })
    return null
  }
}

function useStudioSerializationActions(options: {
  draftModel: LinkedWorkflowDefinitionModel | null
  setDraftModel: React.Dispatch<React.SetStateAction<LinkedWorkflowDefinitionModel | null>>
  subflowPath: SubflowPathSegment[]
  descriptorMap: Map<string, ActivityDescriptor>
  graphState: ReturnType<typeof useWorkflowStudioGraph>
  history: ReturnType<typeof useWorkflowStudioHistory>
  mutations: ReturnType<typeof useWorkflowDefinitionMutations>
  hydratedKeyRef: React.MutableRefObject<string>
  resetSubflowPath: () => void
}) {
  const {
    draftModel, setDraftModel, subflowPath, descriptorMap,
    graphState, history, mutations, hydratedKeyRef, resetSubflowPath,
  } = options

  const buildSerializedModel = React.useCallback(() => {
    if (!draftModel) return null
    return buildSerializedModelWithPath({
      definition: draftModel,
      path: subflowPath,
      nodes: graphState.nodes,
      edges: graphState.edges,
      viewport: graphState.viewport,
      layoutDirection: graphState.layoutDirection,
    })
  }, [draftModel, graphState.edges, graphState.layoutDirection, graphState.nodes, graphState.viewport, subflowPath])

  const applyRawJsonToCanvas = React.useCallback(
    (jsonText: string) => {
      const res = parseRawWorkflowJson(jsonText, descriptorMap)
      if (!res) return false
      history.recordSnapshot({ nodes: graphState.nodes, edges: graphState.edges })
      setDraftModel((prev) => ({ ...prev, ...res.parsed }))
      resetSubflowPath()
      graphState.setNodes(res.nextGraph.nodes)
      graphState.setEdges(graphState.attachEdgeCallbacks(res.nextGraph.edges))
      graphState.setIsEditableFlowchart(res.nextGraph.isEditableFlowchart)
      graphState.setLayoutDirection(res.nextGraph.layoutDirection)
      scheduleElkHydration({
        parsed: res.nextGraph,
        setNodes: graphState.setNodes,
        setEdges: graphState.setEdges,
        attachEdgeCallbacks: graphState.attachEdgeCallbacks,
      })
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
      if (nextModel) setDraftModel(nextModel)
      history.markSaved(savedTick)
    },
    [buildSerializedModel, history, mutations, setDraftModel]
  )

  const handleSave = React.useCallback(
    async (publish: boolean) => {
      const model = buildSerializedModel()
      if (!model) return
      const saved = await mutations.saveDefinition({ model, publish })
      if (publish) hydratedKeyRef.current = ""
      const nextModel = parseWorkflowDefinitionModel(saved) ?? {
        ...draftModel,
        ...model,
        isPublished: publish ? true : draftModel?.isPublished,
      }
      setDraftModel(nextModel as LinkedWorkflowDefinitionModel)
      history.resetClean()
    },
    [buildSerializedModel, draftModel, history, hydratedKeyRef, mutations, setDraftModel]
  )

  return { buildSerializedModel, applyRawJsonToCanvas, saveDraftForTick, handleSave }
}

export function useWorkflowStudio(definitionId: string) {
  const isMobile = useIsMobile()
  useImmersiveMobileShell(isMobile)
  useAutoCollapseSecondaryNav(isMobile)

  const catalog = useWorkflowCatalog()
  const detailQuery = useWorkflowDefinitionDetail(definitionId, "Latest")
  const versionsQuery = useWorkflowDefinitionVersions(definitionId)
  const mutations = useWorkflowDefinitionMutations()
  const history = useWorkflowStudioHistory()

  const [draftModel, setDraftModel] = React.useState<LinkedWorkflowDefinitionModel | null>(null)
  const [inspectorTab, setInspectorTab] = React.useState<StudioInspectorTab>("properties")
  const hydratedKeyRef = React.useRef("")

  const graphState = useWorkflowStudioGraph({ descriptorMap: catalog.descriptorMap, history, setInspectorTab })
  const subflow = useWorkflowSubflowNavigation({
    draftModel, setDraftModel, descriptorMap: catalog.descriptorMap, graphState, history, setInspectorTab,
  })
  useStudioInitialHydration({
    model: detailQuery.data, catalog, graphState, history, hydratedKeyRef, setDraftModel, onHydrate: subflow.resetSubflowPath,
  })

  const serialization = useStudioSerializationActions({
    draftModel, setDraftModel, subflowPath: subflow.subflowPath, descriptorMap: catalog.descriptorMap,
    graphState, history, mutations, hydratedKeyRef, resetSubflowPath: subflow.resetSubflowPath,
  })

  const canAutoSave = Boolean(draftModel && graphState.isEditableFlowchart && !draftModel.isReadonly)
  const autoSave = useStudioDebouncedAutoSave({
    enabled: canAutoSave,
    isDirty: history.isDirty,
    changeTick: history.changeTick,
    isSaving: mutations.isSaving,
    saveDraft: serialization.saveDraftForTick,
  })

  const handlePublish = React.useCallback(async () => {
    autoSave.cancelPending()
    autoSave.setAsyncStatus("saving")
    try {
      await serialization.handleSave(true)
      autoSave.setAsyncStatus("saved")
      autoSave.setLastSavedAt(new Date())
    } catch {
      autoSave.setAsyncStatus("error")
    }
  }, [autoSave, serialization])

  const applySnapshot = (snap: { nodes: typeof graphState.nodes; edges: typeof graphState.edges }) => {
    graphState.setNodes(snap.nodes)
    graphState.setEdges(graphState.attachEdgeCallbacks(snap.edges))
  }

  return {
    isMobile,
    catalog,
    isLoading: detailQuery.isLoading || catalog.isLoadingCatalog,
    isError: detailQuery.isError,
    draftModel,
    versions: versionsQuery.data ?? [],
    ...graphState,
    ...subflow,
    selectedNode: graphState.nodes.find((n) => n.id === graphState.selectedNodeId) ?? null,
    inspectorTab,
    setInspectorTab,
    history,
    mutations,
    saveStatus: autoSave.saveStatus,
    lastSavedAt: autoSave.lastSavedAt,
    retrySave: () => void autoSave.runSave(history.changeTick),
    updateWorkflowMeta: (patch: Partial<LinkedWorkflowDefinitionModel>) => {
      history.markDirty()
      setDraftModel((prev) => (prev ? { ...prev, ...patch } : prev))
    },
    ...serialization,
    handleSave: (publish: boolean) => (publish ? handlePublish() : serialization.handleSave(false)),
    handleUndo: () => history.undo({ nodes: graphState.nodes, edges: graphState.edges }, applySnapshot),
    handleRedo: () => history.redo({ nodes: graphState.nodes, edges: graphState.edges }, applySnapshot),
  }
}
