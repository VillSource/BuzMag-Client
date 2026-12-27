import * as React from "react"
import { cn } from "cn"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import { FileItemActionsMenu } from "@/components/files/file-item-actions-menu"
import { FileThumbnail } from "@/components/files/file-thumbnail"
import {
  FileStatusBadge,
  FileTypeIcon,
  FileVisibilityBadge,
} from "@/components/files/file-type-visual"
import type { FilesCollectionViewProps } from "@/components/files/files-list-view"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { formatFileSize } from "@/lib/files/file-categories"
import { formatFileDate } from "@/lib/files/file-view-helpers"

interface FileGridCardProps {
  file: NormalizedFileAsset
  isSelected: boolean
  isMobile: boolean
  isTrashView: boolean
  showOwnerTypeColumn: boolean
  canMutate: boolean
  isDownloading: boolean
  isRestoring: boolean
  isUpdatingVisibility: boolean
  onSelectFile: (file: NormalizedFileAsset) => void
  onPreview: (file: NormalizedFileAsset) => void
  onDownload: (file: NormalizedFileAsset) => void
  onInspect: (file: NormalizedFileAsset) => void
  onCopyPublicUrl: (file: NormalizedFileAsset) => void
  onToggleVisibility: (
    file: NormalizedFileAsset,
    nextVisibility: VisibilityKey
  ) => void
  onRequestDelete: (file: NormalizedFileAsset) => void
  onRestore: (file: NormalizedFileAsset) => void
}

function handleGridCardKeyDown(options: {
  event: React.KeyboardEvent
  file: NormalizedFileAsset
  isMobile: boolean
  isTrashView: boolean
  onSelectFile: (file: NormalizedFileAsset) => void
  onInspect: (file: NormalizedFileAsset) => void
  onPreview: (file: NormalizedFileAsset) => void
}) {
  const {
    event,
    file,
    isMobile,
    isTrashView,
    onSelectFile,
    onInspect,
    onPreview,
  } = options
  if (event.target !== event.currentTarget) {
    return
  }
  if (event.key === "Enter") {
    event.preventDefault()
    onSelectFile(file)
    if (isTrashView || isMobile) {
      onInspect(file)
    } else {
      onPreview(file)
    }
  } else if (event.key === " ") {
    event.preventDefault()
    onSelectFile(file)
  }
}

function FileGridCardFooter({
  file,
  isTrashView,
  showOwnerTypeColumn,
}: Readonly<{
  file: NormalizedFileAsset
  isTrashView: boolean
  showOwnerTypeColumn: boolean
}>) {
  return (
    <CardFooter className="flex flex-wrap items-center justify-between gap-2 bg-transparent pt-0 text-xs text-muted-foreground">
      <div className="flex min-w-0 flex-wrap items-center gap-1.5">
        <FileVisibilityBadge visibility={file.visibility} />
        <FileStatusBadge status={file.status} />
        {showOwnerTypeColumn && (
          <Badge
            variant="outline"
            className="hidden max-w-28 truncate sm:inline-flex"
          >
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
  )
}

const FileGridCard = React.memo(function FileGridCard({
  file,
  isSelected,
  isMobile,
  isTrashView,
  showOwnerTypeColumn,
  canMutate,
  isDownloading,
  isRestoring,
  isUpdatingVisibility,
  onSelectFile,
  onPreview,
  onDownload,
  onInspect,
  onCopyPublicUrl,
  onToggleVisibility,
  onRequestDelete,
  onRestore,
}: FileGridCardProps) {
  return (
    <Card
      size="sm"
      tabIndex={0}
      aria-selected={isSelected}
      onClick={() => {
        onSelectFile(file)
        if (isMobile) {
          onInspect(file)
        }
      }}
      onDoubleClick={() => {
        if (!isMobile && !isTrashView) {
          onPreview(file)
        }
      }}
      onKeyDown={(event) =>
        handleGridCardKeyDown({
          event,
          file,
          isMobile,
          isTrashView,
          onSelectFile,
          onInspect,
          onPreview,
        })
      }
      className={cn(
        "cursor-pointer transition-colors hover:bg-accent/30 hover:ring-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [content-visibility:auto] [contain-intrinsic-size:260px_240px] [contain:layout_paint_style]",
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
          canMutate={canMutate}
          isDownloading={isDownloading}
          isRestoring={isRestoring}
          isUpdatingVisibility={isUpdatingVisibility}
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
        <FileThumbnail
          file={file}
          variant="grid"
          isTrashView={isTrashView}
        />
      </CardContent>

      <FileGridCardFooter
        file={file}
        isTrashView={isTrashView}
        showOwnerTypeColumn={showOwnerTypeColumn}
      />
    </Card>
  )
})

export function FilesGridView(props: Readonly<FilesCollectionViewProps>) {
  const isMobile = Boolean(props.isMobile)

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {props.files.map((file) => (
        <FileGridCard
          key={file.id}
          file={file}
          isSelected={file.id === props.selectedFileId}
          isMobile={isMobile}
          isTrashView={props.isTrashView}
          showOwnerTypeColumn={props.showOwnerTypeColumn}
          canMutate={props.canMutateFile(file)}
          isDownloading={props.downloadingFileId === file.id}
          isRestoring={props.restoringFileId === file.id}
          isUpdatingVisibility={props.updatingVisibilityFileId === file.id}
          onSelectFile={props.onSelectFile}
          onPreview={props.onPreview}
          onDownload={props.onDownload}
          onInspect={props.onInspect}
          onCopyPublicUrl={props.onCopyPublicUrl}
          onToggleVisibility={props.onToggleVisibility}
          onRequestDelete={props.onRequestDelete}
          onRestore={props.onRestore}
        />
      ))}
    </div>
  )
}
