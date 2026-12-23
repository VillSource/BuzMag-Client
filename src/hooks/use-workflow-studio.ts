import * as React from "react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import {
  useImmersiveMobileShell,
  useShellChrome,
} from "@/components/shell/shell-chrome-context"
import {
  buildHydratedKey,
  mergeSavedDraftModel,
  parseRawWorkflowJson,
  type StudioAutoSaveStatus,
  useStudioDebouncedAutoSave,
  useStudioSaveShortcuts,
} from "@/hooks/use-workflow-auto-save"
import { useIsMobile } from "@/hooks/use-mobile"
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
    graphState.setActiveKind(parsed.kind)
    graphState.setIsEditableFlowchart(parsed.isEditableFlowchart)
    graphState.setLayoutDirection(parsed.layoutDirection)
    graphState.setSelectedEdgeId(null)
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
      history.recordSnapshot({ nodes: graphState.rawNodes, edges: graphState.edges })
      setDraftModel((prev) => ({ ...prev, ...res.parsed }))
      resetSubflowPath()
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
      if (nextModel) {
        hydratedKeyRef.current = buildHydratedKey(nextModel, hydratedKeyRef.current)
        setDraftModel((prev) =>
          mergeSavedDraftModel(prev, nextModel, history.changeTickRef.current === savedTick)
        )
      }
      history.markSaved(savedTick)
    },
    [buildSerializedModel, history, hydratedKeyRef, mutations, setDraftModel]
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
      hydratedKeyRef.current = buildHydratedKey(nextModel, hydratedKeyRef.current)
      setDraftModel(nextModel)
      history.markSaved(saveTick)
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
  const [isPublishing, setIsPublishing] = React.useState(false)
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
    enabled: canAutoSave && !isPublishing,
    isDirty: history.isDirty,
    changeTick: history.changeTick,
    saveDraft: serialization.saveDraftForTick,
  })
  const retrySave = React.useCallback(
    () => void autoSave.runSave(history.changeTickRef.current),
    [autoSave, history.changeTickRef]
  )
  useStudioSaveShortcuts({ enabled: canAutoSave && !isPublishing, isDirty: history.isDirty, onSaveNow: retrySave })

  const handlePublish = React.useCallback(async () => {
    autoSave.cancelPending()
    setIsPublishing(true)
    autoSave.setAsyncStatus("saving")
    try {
      await serialization.handleSave(true)
      autoSave.setAsyncStatus("saved")
      autoSave.setLastSavedAt(new Date())
    } catch {
      autoSave.setAsyncStatus("error")
    } finally {
      setIsPublishing(false)
    }
  }, [autoSave, serialization])

  const applySnapshot = (snap: { nodes: typeof graphState.nodes; edges: typeof graphState.edges }) => {
    graphState.setNodes(snap.nodes)
    graphState.setEdges(graphState.attachEdgeCallbacks(snap.edges))
  }

  return {
    isMobile, catalog,
    isLoading: detailQuery.isLoading || catalog.isLoadingCatalog,
    isError: detailQuery.isError,
    draftModel,
    versions: versionsQuery.data ?? [],
    ...graphState, ...subflow,
    selectedNode: graphState.nodes.find((n) => n.id === graphState.selectedNodeId) ?? null,
    selectedEdge:
      graphState.activeKind === "statemachine"
        ? (graphState.edges.find((e) => e.id === graphState.selectedEdgeId) ?? null)
        : null,
    inspectorTab, setInspectorTab, history, mutations,
    saveStatus: autoSave.saveStatus,
    lastSavedAt: autoSave.lastSavedAt,
    isPublishing,
    retrySave,
    updateWorkflowMeta: (patch: Partial<LinkedWorkflowDefinitionModel>) => {
      history.markDirty()
      setDraftModel((prev) => (prev ? { ...prev, ...patch } : prev))
    },
    ...serialization,
    handleSave: (publish: boolean) => (publish ? handlePublish() : serialization.handleSave(false)),
    handleUndo: () => history.undo({ nodes: graphState.rawNodes, edges: graphState.edges }, applySnapshot),
    handleRedo: () => history.redo({ nodes: graphState.rawNodes, edges: graphState.edges }, applySnapshot),
  }
}
