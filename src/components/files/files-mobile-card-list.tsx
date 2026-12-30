import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import { FileItemActionsMenu } from "@/components/files/file-item-actions-menu"
import {
  FileStatusBadge,
  FileTypeIcon,
  FileVisibilityBadge,
} from "@/components/files/file-type-visual"
import type { FilesCollectionViewProps } from "@/components/files/files-list-view"
import { Badge } from "@/components/ui/badge"
import { Card } from "@/components/ui/card"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { formatFileSize } from "@/lib/files/file-categories"
import { formatFileDate } from "@/lib/files/file-view-helpers"

function MobileFileCard({
  file,
  isSelected,
  props,
}: Readonly<{
  file: NormalizedFileAsset
  isSelected: boolean
  props: FilesCollectionViewProps
}>) {
  const { t } = useTranslation()
  const displayDate = props.isTrashView
    ? (file.deletedOnUtc ?? file.createdAtUtc)
    : file.createdAtUtc

  return (
    <Card
      size="sm"
      tabIndex={0}
      aria-selected={isSelected}
      onClick={() => {
        props.onSelectFile(file)
        props.onInspect(file)
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) {
          return
        }
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault()
          props.onSelectFile(file)
          props.onInspect(file)
        }
      }}
      className={cn(
        "cursor-pointer gap-0 py-2.5 transition-colors active:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
        isSelected && "bg-accent/40 ring-2 ring-primary/60"
      )}
    >
      <div className="flex items-start gap-3 px-3">
        <FileTypeIcon
          fileName={file.originalFileName}
          category={file.category}
          size="md"
          className="mt-0.5"
        />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium leading-snug" title={file.originalFileName}>
            {file.originalFileName}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
            {formatFileSize(file.sizeBytes)} · {formatFileDate(displayDate)}
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <FileVisibilityBadge visibility={file.visibility} />
            {file.category && (
              <Badge variant="outline" className="text-[11px]">
                {t(`filesExtra.dynamic.category.${file.category}`, { defaultValue: file.category })}
              </Badge>
            )}
            {props.showOwnerTypeColumn && (
              <Badge variant="secondary" className="text-[11px]">
                {file.ownerType}
              </Badge>
            )}
            <FileStatusBadge status={file.status} />
          </div>
        </div>
        <div className="-mr-1 shrink-0">
          <FileItemActionsMenu
            file={file}
            isTrashView={props.isTrashView}
            canMutate={props.canMutateFile(file)}
            isDownloading={props.downloadingFileId === file.id}
            isRestoring={props.restoringFileId === file.id}
            isUpdatingVisibility={props.updatingVisibilityFileId === file.id}
            onPreview={props.onPreview}
            onDownload={props.onDownload}
            onInspect={props.onInspect}
            onCopyPublicUrl={props.onCopyPublicUrl}
            onToggleVisibility={props.onToggleVisibility}
            onRequestDelete={props.onRequestDelete}
            onRestore={props.onRestore}
          />
        </div>
      </div>
    </Card>
  )
}

export function FilesMobileCardList(props: Readonly<FilesCollectionViewProps>) {
  return (
    <div className="flex flex-col gap-2">
      {props.files.map((file) => (
        <MobileFileCard
          key={file.id}
          file={file}
          isSelected={file.id === props.selectedFileId}
          props={props}
        />
      ))}
    </div>
  )
}
