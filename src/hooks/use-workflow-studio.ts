import * as React from "react"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import {
  useImmersiveMobileShell,
  useShellChrome,
} from "@/components/shell/shell-chrome-context"
import {
  buildHydratedKey,
  useStudioDebouncedAutoSave,
  useStudioSaveShortcuts,
  useStudioSerializationActions,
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
import { deserializeDefinitionToFlow } from "@/lib/workflows/elsa-flowchart-codec"
import type { StudioInspectorTab } from "@/lib/workflows/workflow-types"

export type { StudioAutoSaveStatus } from "@/hooks/use-workflow-auto-save"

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
    const key = buildHydratedKey(model)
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
      onLayoutComplete: graphState.bumpElkLayoutTick,
    })
  }, [catalog, graphState, history, hydratedKeyRef, model, onHydrate, setDraftModel])
}

function isStudioHydrating(
  detail: LinkedWorkflowDefinitionModel | null | undefined,
  draft: LinkedWorkflowDefinitionModel | null
): boolean {
  if (!detail) return false
  if (!draft) return true
  return (draft.definitionId ?? draft.id) !== (detail.definitionId ?? detail.id)
}

function resolveSelectedStudioEdge(graphState: ReturnType<typeof useWorkflowStudioGraph>) {
  if (graphState.activeKind !== "statemachine") return null
  return graphState.edges.find((e) => e.id === graphState.selectedEdgeId) ?? null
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
    definitionId, draftModel, setDraftModel, subflowPath: subflow.subflowPath, descriptorMap: catalog.descriptorMap,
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

  const isHydrating = isStudioHydrating(detailQuery.data, draftModel)
  const retryLoad = React.useCallback(() => {
    void detailQuery.refetch()
    catalog.refetchCatalog()
  }, [catalog, detailQuery])

  return {
    isMobile, catalog,
    isLoading: detailQuery.isLoading || catalog.isLoadingCatalog || isHydrating,
    isError: detailQuery.isError,
    retryLoad,
    draftModel,
    versions: versionsQuery.data ?? [],
    ...graphState, ...subflow,
    selectedNode: graphState.nodes.find((n) => n.id === graphState.selectedNodeId) ?? null,
    selectedEdge: resolveSelectedStudioEdge(graphState),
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
