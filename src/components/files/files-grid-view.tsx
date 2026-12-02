import { cn } from "cn"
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

function handleGridCardKeyDown(options: {
  event: React.KeyboardEvent
  file: NormalizedFileAsset
  isMobile: boolean
  props: FilesCollectionViewProps
}) {
  const { event, file, isMobile, props } = options
  if (event.target !== event.currentTarget) {
    return
  }
  if (event.key === "Enter") {
    event.preventDefault()
    props.onSelectFile(file)
    if (props.isTrashView || isMobile) {
      props.onInspect(file)
    } else {
      props.onPreview(file)
    }
  } else if (event.key === " ") {
    event.preventDefault()
    props.onSelectFile(file)
  }
}

function FileGridCard({
  file,
  isSelected,
  props,
}: {
  file: NormalizedFileAsset
  isSelected: boolean
  props: FilesCollectionViewProps
}) {
  const isMobile = Boolean(props.isMobile)

  return (
    <Card
      size="sm"
      tabIndex={0}
      aria-selected={isSelected}
      onClick={() => {
        props.onSelectFile(file)
        if (isMobile) {
          props.onInspect(file)
        }
      }}
      onDoubleClick={() => {
        if (!isMobile && !props.isTrashView) {
          props.onPreview(file)
        }
      }}
      onKeyDown={(event) =>
        handleGridCardKeyDown({ event, file, isMobile, props })
      }
      className={cn(
        "cursor-pointer transition-all hover:bg-accent/30 hover:ring-foreground/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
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
      </CardHeader>

      <CardContent>
        <FileThumbnail
          file={file}
          variant="grid"
          isTrashView={props.isTrashView}
        />
      </CardContent>

      <CardFooter className="flex flex-wrap items-center justify-between gap-2 bg-transparent pt-0 text-xs text-muted-foreground">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5">
          <FileVisibilityBadge visibility={file.visibility} />
          <FileStatusBadge status={file.status} />
          {props.showOwnerTypeColumn && (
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
            props.isTrashView
              ? (file.deletedOnUtc ?? file.createdAtUtc)
              : file.createdAtUtc
          )}
        </span>
      </CardFooter>
    </Card>
  )
}

export function FilesGridView(props: FilesCollectionViewProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {props.files.map((file) => (
        <FileGridCard
          key={file.id}
          file={file}
          isSelected={file.id === props.selectedFileId}
          props={props}
        />
      ))}
    </div>
  )
}
