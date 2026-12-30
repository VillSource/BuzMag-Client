import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { AlertCircleIcon, CheckCircle2Icon, Loader2Icon } from "lucide-react"
import type { StudioAutoSaveStatus } from "@/hooks/use-workflow-auto-save"

export function StudioAutoSaveBadge({
  status,
  lastSavedAt,
  onRetry,
}: Readonly<{
  status: StudioAutoSaveStatus
  lastSavedAt: Date | null
  onRetry: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (status === "saving") {
    return (
      <span
        title={workflowT("workflows.text.saving_draft", { defaultValue: "Saving draft..." })}
        className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-muted-foreground"
      >
        <Loader2Icon className="size-3.5 animate-spin" />
        <span className="hidden md:inline">
          {workflowT("workflows.text.saving", { defaultValue: "Saving..." })}
        </span>
      </span>
    )
  }
  if (status === "pending") {
    return (
      <span
        title={workflowT("workflows.text.unsaved_changes", { defaultValue: "Unsaved changes" })}
        className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-amber-600 dark:text-amber-400"
      >
        <span className="size-2 rounded-full bg-amber-500" />
        <span className="hidden md:inline">
          {workflowT("workflows.text.unsaved", { defaultValue: "Unsaved" })}
        </span>
      </span>
    )
  }
  if (status === "error") {
    return (
      <button
        type="button"
        onClick={onRetry}
        title={workflowT("workflows.text.save_failed_click_to_retry", {
          defaultValue: "Save failed — click to retry",
        })}
        className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-destructive hover:underline"
      >
        <AlertCircleIcon className="size-3.5" />
        <span className="hidden md:inline">
          {workflowT("workflows.text.save_failed_retry", { defaultValue: "Save failed · Retry" })}
        </span>
      </button>
    )
  }
  if (status === "saved") {
    const timeLabel = lastSavedAt
      ? lastSavedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
      : ""
    return (
      <span
        title={
          timeLabel
            ? workflowT("workflows.text.saved_at", { time: timeLabel })
            : workflowT("workflows.text.saved")
        }
        className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-emerald-600 dark:text-emerald-400"
      >
        <CheckCircle2Icon className="size-3.5" />
        <span className="hidden md:inline">
          {timeLabel
            ? workflowT("workflows.text.saved_time", { time: timeLabel })
            : workflowT("workflows.text.saved")}
        </span>
      </span>
    )
  }
  return null
}
