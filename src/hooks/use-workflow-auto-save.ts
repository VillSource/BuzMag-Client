import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import { toast } from "@/components/ui/toast"
import type { useWorkflowDefinitionMutations } from "@/hooks/use-workflow-definitions"
import { scheduleElkHydration } from "@/hooks/use-workflow-elk-layout"
import type { useWorkflowStudioGraph } from "@/hooks/use-workflow-studio-graph"
import type { useWorkflowStudioHistory } from "@/hooks/use-workflow-studio-history"
import { parseWorkflowDefinitionModel } from "@/lib/workflows/elsa-api-parsers"
import { deserializeDefinitionToFlow } from "@/lib/workflows/elsa-flowchart-codec"
import {
  buildSerializedModelWithPath,
  type SubflowPathSegment,
} from "@/lib/workflows/elsa-subworkflow"

export type StudioAutoSaveStatus = "idle" | "pending" | "saving" | "saved" | "error"

const AUTO_SAVE_DEBOUNCE_MS = 1200

export function mergeSavedDraftModel(
  prev: LinkedWorkflowDefinitionModel | null,
  nextModel: LinkedWorkflowDefinitionModel,
  isCurrent: boolean
): LinkedWorkflowDefinitionModel {
  if (isCurrent || !prev) return nextModel
  return {
    ...prev,
    id: nextModel.id ?? prev.id,
    definitionId: nextModel.definitionId ?? prev.definitionId,
    version: nextModel.version ?? prev.version,
    isLatest: nextModel.isLatest ?? prev.isLatest,
    isPublished: nextModel.isPublished ?? prev.isPublished,
  }
}

export function buildHydratedKey(model: LinkedWorkflowDefinitionModel): string {
  return `${model.id ?? model.definitionId}:${model.version ?? ""}`
}

export function parseRawWorkflowJson(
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

export function useStudioDebouncedAutoSave(options: {
  enabled: boolean
  isDirty: boolean
  changeTick: number
  saveDraft: (savedTick: number) => Promise<void>
}) {
  const { enabled, isDirty, changeTick, saveDraft } = options
  const [asyncStatus, setAsyncStatus] = React.useState<"idle" | "saving" | "saved" | "error">(
    "idle"
  )
  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null)
  const timerRef = React.useRef<number | null>(null)
  const inFlightRef = React.useRef(false)
  const queuedTickRef = React.useRef<number | null>(null)
  const saveDraftRef = React.useRef(saveDraft)

  React.useEffect(() => {
    saveDraftRef.current = saveDraft
  }, [saveDraft])

  const cancelPending = React.useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    queuedTickRef.current = null
  }, [])

  const runSave = React.useCallback(async (initialTick: number): Promise<void> => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (inFlightRef.current) {
      queuedTickRef.current = initialTick
      return
    }
    inFlightRef.current = true
    const flushTick = async (currentTick: number): Promise<void> => {
      queuedTickRef.current = null
      setAsyncStatus("saving")
      await saveDraftRef.current(currentTick)
      const nextTick = queuedTickRef.current
      setAsyncStatus(nextTick === null ? "saved" : "idle")
      setLastSavedAt(new Date())
      if (nextTick !== null) {
        return flushTick(nextTick)
      }
    }
    try {
      await flushTick(initialTick)
    } catch {
      queuedTickRef.current = null
      setAsyncStatus("error")
    } finally {
      inFlightRef.current = false
    }
  }, [])

  React.useEffect(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
    if (!enabled || !isDirty || changeTick === 0) return

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      void runSave(changeTick)
    }, AUTO_SAVE_DEBOUNCE_MS)

    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [changeTick, enabled, isDirty, runSave])

  let saveStatus: StudioAutoSaveStatus = asyncStatus
  if (asyncStatus !== "saving" && asyncStatus !== "error" && isDirty && enabled) {
    saveStatus = "pending"
  }

  return {
    saveStatus,
    setAsyncStatus,
    lastSavedAt,
    setLastSavedAt,
    cancelPending,
    runSave,
    inFlightRef,
  }
}

export function useStudioSaveShortcuts(options: {
  enabled: boolean
  isDirty: boolean
  onSaveNow: () => void
}) {
  const { enabled, isDirty, onSaveNow } = options
  React.useEffect(() => {
    if (!enabled) return
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s") {
        event.preventDefault()
        onSaveNow()
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [enabled, onSaveNow])

  React.useEffect(() => {
    if (!enabled || !isDirty) return
    const onBeforeUnload = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener("beforeunload", onBeforeUnload)
    return () => window.removeEventListener("beforeunload", onBeforeUnload)
  }, [enabled, isDirty])
}

export function useStudioSerializationActions(options: {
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
}) {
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
