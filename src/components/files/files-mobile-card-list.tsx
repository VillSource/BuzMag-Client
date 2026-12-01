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
import { formatFileSize } from "@/lib/files/file-categories"
import { formatFileDate } from "@/lib/files/file-view-helpers"

export function FilesMobileCardList({
  files,
  selectedFileId,
  showOwnerTypeColumn,
  isTrashView,
  canMutateFile,
  onSelectFile,
  onPreview,
  onDownload,
  onInspect,
  onCopyPublicUrl,
  onToggleVisibility,
  onRequestDelete,
  onRestore,
}: FilesCollectionViewProps) {
  return (
    <div className="flex flex-col gap-2">
      {files.map((file) => {
        const isSelected = file.id === selectedFileId
        const displayDate = isTrashView
          ? (file.deletedOnUtc ?? file.createdAtUtc)
          : file.createdAtUtc

        return (
          <Card
            key={file.id}
            size="sm"
            onClick={() => {
              onSelectFile(file)
              onInspect(file)
            }}
            className={cn(
              "cursor-pointer gap-0 py-2.5 transition-colors active:bg-accent/50",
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
                <p
                  className="truncate text-sm font-medium leading-snug"
                  title={file.originalFileName}
                >
                  {file.originalFileName}
                </p>

                <p className="mt-0.5 text-xs text-muted-foreground tabular-nums">
                  {formatFileSize(file.sizeBytes)} ·{" "}
                  {formatFileDate(displayDate)}
                </p>

                <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                  <FileVisibilityBadge visibility={file.visibility} />
                  {file.category && (
                    <Badge variant="outline" className="text-[11px]">
                      {file.category}
                    </Badge>
                  )}
                  {showOwnerTypeColumn && (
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
                  isTrashView={isTrashView}
                  canMutate={canMutateFile(file)}
                  onPreview={onPreview}
                  onDownload={onDownload}
                  onInspect={onInspect}
                  onCopyPublicUrl={onCopyPublicUrl}
                  onToggleVisibility={onToggleVisibility}
                  onRequestDelete={onRequestDelete}
                  onRestore={onRestore}
                />
              </div>
            </div>
          </Card>
        )
      })}
    </div>
  )
}
