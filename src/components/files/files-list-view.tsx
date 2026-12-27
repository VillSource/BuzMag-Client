import type { VisibilityKey } from "@/api/generated/types/Visibility"
import { FileItemActionsMenu } from "@/components/files/file-item-actions-menu"
import {
  FileStatusBadge,
  FileTypeIcon,
  FileVisibilityBadge,
} from "@/components/files/file-type-visual"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { formatFileSize } from "@/lib/files/file-categories"
import { formatFileDate } from "@/lib/files/file-view-helpers"

export interface FilesCollectionViewProps {
  files: NormalizedFileAsset[]
  isMobile?: boolean
  selectedFileId?: string
  downloadingFileId?: string | null
  restoringFileId?: string | null
  updatingVisibilityFileId?: string | null
  showOwnerTypeColumn: boolean
  isTrashView: boolean
  canMutateFile: (file: NormalizedFileAsset) => boolean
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

interface FileListRowProps {
  file: NormalizedFileAsset
  isSelected: boolean
  showOwnerTypeColumn: boolean
  isTrashView: boolean
  canMutate: boolean
  actions: Omit<
    FilesCollectionViewProps,
    | "files"
    | "isMobile"
    | "selectedFileId"
    | "showOwnerTypeColumn"
    | "isTrashView"
    | "canMutateFile"
  >
}

function FileListRow({
  file,
  isSelected,
  showOwnerTypeColumn,
  isTrashView,
  canMutate,
  actions,
}: Readonly<FileListRowProps>) {
  const displayDate = isTrashView
    ? (file.deletedOnUtc ?? file.createdAtUtc)
    : file.createdAtUtc

  return (
    <TableRow
      tabIndex={0}
      aria-selected={isSelected}
      data-state={isSelected ? "selected" : undefined}
      onClick={() => actions.onSelectFile(file)}
      onDoubleClick={() => {
        if (!isTrashView) {
          actions.onPreview(file)
        }
      }}
      onKeyDown={(event) => {
        if (event.target !== event.currentTarget) {
          return
        }
        if (event.key === "Enter") {
          event.preventDefault()
          actions.onSelectFile(file)
          if (isTrashView) {
            actions.onInspect(file)
          } else {
            actions.onPreview(file)
          }
        } else if (event.key === " ") {
          event.preventDefault()
          actions.onSelectFile(file)
        }
      }}
      className="cursor-pointer focus-visible:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset"
    >
      <TableCell className="max-w-0 pl-4">
        <div className="flex min-w-0 items-center gap-3">
          <FileTypeIcon
            fileName={file.originalFileName}
            category={file.category}
            size="sm"
          />
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <span
              className="truncate font-medium"
              title={file.originalFileName}
            >
              {file.originalFileName}
            </span>
            <FileStatusBadge status={file.status} />
          </div>
        </div>
      </TableCell>

      <TableCell className="hidden md:table-cell">
        <Badge variant="outline">{file.category ?? "Other"}</Badge>
      </TableCell>

      {showOwnerTypeColumn && (
        <TableCell className="hidden lg:table-cell">
          <Badge variant="secondary">{file.ownerType}</Badge>
        </TableCell>
      )}

      <TableCell className="hidden sm:table-cell">
        <FileVisibilityBadge visibility={file.visibility} />
      </TableCell>

      <TableCell className="hidden text-muted-foreground tabular-nums md:table-cell">
        {formatFileSize(file.sizeBytes)}
      </TableCell>

      <TableCell className="hidden text-muted-foreground xl:table-cell">
        {formatFileDate(displayDate)}
      </TableCell>

      <TableCell className="pr-3 text-right">
        <FileItemActionsMenu
          file={file}
          isTrashView={isTrashView}
          canMutate={canMutate}
          isDownloading={actions.downloadingFileId === file.id}
          isRestoring={actions.restoringFileId === file.id}
          isUpdatingVisibility={actions.updatingVisibilityFileId === file.id}
          onPreview={actions.onPreview}
          onDownload={actions.onDownload}
          onInspect={actions.onInspect}
          onCopyPublicUrl={actions.onCopyPublicUrl}
          onToggleVisibility={actions.onToggleVisibility}
          onRequestDelete={actions.onRequestDelete}
          onRestore={actions.onRestore}
        />
      </TableCell>
    </TableRow>
  )
}

export function FilesListView({
  files,
  selectedFileId,
  showOwnerTypeColumn,
  isTrashView,
  canMutateFile,
  ...actions
}: Readonly<FilesCollectionViewProps>) {
  return (
    <div className="rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-[40%] pl-4">Name</TableHead>
            <TableHead className="hidden md:table-cell">Category</TableHead>
            {showOwnerTypeColumn && (
              <TableHead className="hidden lg:table-cell">Resource</TableHead>
            )}
            <TableHead className="hidden sm:table-cell">Visibility</TableHead>
            <TableHead className="hidden md:table-cell">Size</TableHead>
            <TableHead className="hidden xl:table-cell">
              {isTrashView ? "Deleted" : "Uploaded"}
            </TableHead>
            <TableHead className="w-12 pr-3 text-right">
              <span className="sr-only">Actions</span>
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {files.map((file) => (
            <FileListRow
              key={file.id}
              file={file}
              isSelected={file.id === selectedFileId}
              showOwnerTypeColumn={showOwnerTypeColumn}
              isTrashView={isTrashView}
              canMutate={canMutateFile(file)}
              actions={actions}
            />
          ))}
        </TableBody>
      </Table>
    </div>
  )
}
