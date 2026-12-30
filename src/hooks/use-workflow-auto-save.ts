import * as React from "react"
import i18n from "@/lib/i18n"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import { toast } from "@/components/ui/toast"
import { deserializeDefinitionToFlow } from "@/lib/workflows/elsa-flowchart-codec"
import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"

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
  return `${model.id?.trim() || model.definitionId}:${model.version ?? ""}`
}

export function parseRawWorkflowJson(
  jsonText: string,
  descriptorMap: Map<string, ActivityDescriptor>
) {
  try {
    const value: unknown = JSON.parse(jsonText)
    if (!isPlainObject(value)) {
      throw new Error("A workflow definition must be a JSON object.")
    }
    const parsed = value as LinkedWorkflowDefinitionModel
    const nextGraph = deserializeDefinitionToFlow({ definition: parsed, descriptorMap })
    toast.add({ type: "success", title: i18n.t("workflowsUi.studio.toasts.jsonApplied") })
    return { parsed, nextGraph }
  } catch (err) {
    toast.add({
      type: "error",
      title: i18n.t("workflowsUi.studio.toasts.invalidJsonTitle"),
      description:
        err instanceof Error ? err.message : i18n.t("workflowsUi.studio.toasts.syntaxError"),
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

export { useStudioSerializationActions } from "@/hooks/use-studio-serialization-actions"
