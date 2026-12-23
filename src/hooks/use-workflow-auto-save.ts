import * as React from "react"

export type StudioAutoSaveStatus = "idle" | "pending" | "saving" | "saved" | "error"

const AUTO_SAVE_DEBOUNCE_MS = 1500

export function useStudioDebouncedAutoSave(options: {
  enabled: boolean
  isDirty: boolean
  changeTick: number
  isSaving: boolean
  saveDraft: (savedTick: number) => Promise<void>
}) {
  const { enabled, isDirty, changeTick, isSaving, saveDraft } = options
  const [asyncStatus, setAsyncStatus] = React.useState<"idle" | "saving" | "saved" | "error">("idle")
  const [lastSavedAt, setLastSavedAt] = React.useState<Date | null>(null)
  const timerRef = React.useRef<number | null>(null)

  const cancelPending = React.useCallback(() => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }, [])

  const runSave = React.useCallback(
    (savedTick: number) => {
      cancelPending()
      setAsyncStatus("saving")
      return saveDraft(savedTick)
        .then(() => {
          setAsyncStatus("saved")
          setLastSavedAt(new Date())
        })
        .catch(() => {
          setAsyncStatus("error")
        })
    },
    [cancelPending, saveDraft]
  )

  React.useEffect(() => {
    cancelPending()
    if (!enabled || !isDirty || changeTick === 0) return

    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      if (isSaving) return
      void runSave(changeTick)
    }, AUTO_SAVE_DEBOUNCE_MS)

    return cancelPending
  }, [cancelPending, changeTick, enabled, isDirty, isSaving, runSave])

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
  }
}
