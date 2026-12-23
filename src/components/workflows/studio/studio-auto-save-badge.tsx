import {
  AlertCircleIcon,
  CheckCircle2Icon,
  Loader2Icon,
} from "lucide-react"
import type { StudioAutoSaveStatus } from "@/hooks/use-workflow-auto-save"

export function StudioAutoSaveBadge({
  status,
  lastSavedAt,
  onRetry,
}: {
  status: StudioAutoSaveStatus
  lastSavedAt: Date | null
  onRetry: () => void
}) {
  if (status === "saving") {
    return (
      <span className="hidden items-center gap-1 text-xs font-medium text-muted-foreground md:inline-flex">
        <Loader2Icon className="size-3 animate-spin" />
        Saving...
      </span>
    )
  }
  if (status === "pending") {
    return (
      <span className="hidden items-center gap-1 text-xs font-medium text-amber-600 md:inline-flex dark:text-amber-400">
        <span className="size-1.5 rounded-full bg-amber-500" />
        Unsaved
      </span>
    )
  }
  if (status === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        className="hidden items-center gap-1 text-xs font-medium text-destructive hover:underline md:inline-flex"
      >
        <AlertCircleIcon className="size-3" />
        Save failed · Retry
      </button>
    )
  }
  if (status === "saved") {
    const timeLabel = lastSavedAt
      ? lastSavedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : ""
    return (
      <span
        title={timeLabel ? `Auto-saved at ${timeLabel}` : "Auto-saved"}
        className="hidden items-center gap-1 text-xs font-medium text-emerald-600 md:inline-flex dark:text-emerald-400"
      >
        <CheckCircle2Icon className="size-3" />
        Saved
      </span>
    )
  }
  return null
}
