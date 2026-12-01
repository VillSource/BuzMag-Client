import * as React from "react"
import { cn } from "cn"
import { FileItemActionsMenu } from "@/components/files/file-item-actions-menu"
import {
  FileStatusBadge,
  FileTypeIcon,
  FileVisibilityBadge,
} from "@/components/files/file-type-visual"
import type { FilesCollectionViewProps } from "@/components/files/files-list-view"
import { AspectRatio } from "@/components/ui/aspect-ratio"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { formatFileSize, isImageFile } from "@/lib/files/file-categories"
import { formatFileDate } from "@/lib/files/file-view-helpers"

function DriveGridPreview({ file }: { file: NormalizedFileAsset }) {
  const [imageError, setImageError] = React.useState(false)
  const canShowThumb =
    !imageError &&
    Boolean(file.publicUrl) &&
    isImageFile(file.originalFileName, file.contentType)

  return (
    <AspectRatio
      ratio={16 / 10}
      className="flex items-center justify-center overflow-hidden rounded-lg bg-muted/50"
    >
      {canShowThumb && file.publicUrl ? (
        <img
          src={file.publicUrl}
          alt={file.originalFileName}
          loading="lazy"
          onError={() => setImageError(true)}
          className="h-full w-full object-cover transition-transform duration-200 group-hover/card:scale-[1.02]"
        />
      ) : (
        <FileTypeIcon
          fileName={file.originalFileName}
          category={file.category}
          size="lg"
        />
      )}
    </AspectRatio>
  )
}

export function FilesGridView({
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
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {files.map((file) => {
        const isSelected = file.id === selectedFileId

        return (
          <Card
            key={file.id}
            size="sm"
            onClick={() => onSelectFile(file)}
            onDoubleClick={() => {
              if (!isTrashView) {
                onPreview(file)
              }
            }}
            className={cn(
              "cursor-pointer transition-all hover:bg-accent/30 hover:ring-foreground/20",
              isSelected && "bg-accent/40 ring-2 ring-primary/60"
            )}
          >
            <CardHeader className="flex flex-row items-center gap-2 space-y-0">
              <FileTypeIcon
                fileName={file.originalFileName}
                category={file.category}
                size="sm"
              />
              <span
                className="min-w-0 flex-1 truncate text-sm font-medium"
                title={file.originalFileName}
              >
                {file.originalFileName}
              </span>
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
            </CardHeader>

            <CardContent>
              <DriveGridPreview file={file} />
            </CardContent>

            <CardFooter className="flex items-center justify-between gap-2 bg-transparent pt-0 text-xs text-muted-foreground">
              <div className="flex min-w-0 items-center gap-1.5">
                <FileVisibilityBadge visibility={file.visibility} />
                <FileStatusBadge status={file.status} />
                {showOwnerTypeColumn && (
                  <Badge variant="outline" className="hidden sm:inline-flex">
                    {file.ownerType}
                  </Badge>
                )}
              </div>
              <span className="shrink-0 tabular-nums">
                {formatFileSize(file.sizeBytes)} ·{" "}
                {formatFileDate(
                  isTrashView
                    ? (file.deletedOnUtc ?? file.createdAtUtc)
                    : file.createdAtUtc
                )}
              </span>
            </CardFooter>
          </Card>
        )
      })}
    </div>
  )
}
