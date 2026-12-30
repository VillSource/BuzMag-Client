import i18n from "@/lib/i18n"
import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import { CheckCircle2Icon, OctagonAlertIcon, XIcon } from "lucide-react"
import { FileTypeIcon } from "@/components/files/file-type-visual"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Spinner } from "@/components/ui/spinner"
import { formatFileSize, type FileCategoryKey } from "@/lib/files/file-categories"

export type UploadQueueStatus =
  | "ready"
  | "invalid"
  | "requesting"
  | "uploading"
  | "finalizing"
  | "done"
  | "error"

export interface UploadQueueEntry {
  id: string
  file: File
  category: FileCategoryKey | null
  status: UploadQueueStatus
  progress: number
  error?: string
}

function getBusyStageLabel(entry: UploadQueueEntry): string | null {
  if (entry.status === "requesting") {
    return i18n.t("filesExtra.dynamic.preparing")
  }
  if (entry.status === "finalizing") {
    return i18n.t("filesExtra.dynamic.finalizing")
  }
  if (entry.status === "uploading") {
    return `${entry.progress}%`
  }
  return null
}

function UploadStatusIndicator({ entry }: Readonly<{ entry: UploadQueueEntry }>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  if (entry.status === "done") {
    return (
      <Badge variant="secondary" className="gap-1">
        <CheckCircle2Icon className="size-3 text-emerald-600" />
        {_filesExtraT("filesExtra.text.k80c494898a", { defaultValue: "Uploaded" })}
      </Badge>
    )
  }
  if (entry.status === "invalid" || entry.status === "error") {
    return (
      <Badge variant="destructive" className="gap-1">
        <OctagonAlertIcon className="size-3" />
        {_filesExtraT(
          entry.status === "invalid" ? "filesExtra.dynamic.invalid" : "filesExtra.dynamic.failed"
        )}
      </Badge>
    )
  }
  const busyLabel = getBusyStageLabel(entry)
  if (busyLabel) {
    return (
      <Badge variant="outline" className="gap-1">
        <Spinner className="size-3" />
        {busyLabel}
      </Badge>
    )
  }
  return entry.category ? (
    <Badge variant="outline">
      {_filesExtraT(`filesExtra.dynamic.category.${entry.category}`, {
        defaultValue: entry.category,
      })}
    </Badge>
  ) : null
}

export function FileUploadQueueItem({
  entry,
  disabled,
  onRemove,
}: Readonly<{
  entry: UploadQueueEntry
  disabled: boolean
  onRemove: (id: string) => void
}>) {
  const { t } = useFilesExtraTranslation()
  const isBusy = getBusyStageLabel(entry) !== null

  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-2.5">
      <div className="flex items-center gap-2.5">
        <FileTypeIcon fileName={entry.file.name} category={entry.category} size="sm" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{entry.file.name}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {formatFileSize(entry.file.size)}
          </p>
        </div>

        <UploadStatusIndicator entry={entry} />

        {!isBusy && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            disabled={disabled}
            onClick={() => onRemove(entry.id)}
            aria-label={t("chatExtra.text.remove_named", { name: entry.file.name })}
          >
            <XIcon className="size-3.5" />
          </Button>
        )}
      </div>

      {isBusy && <Progress value={entry.progress} />}

      {entry.error && <p className="text-xs break-words text-destructive">{entry.error}</p>}
    </div>
  )
}
