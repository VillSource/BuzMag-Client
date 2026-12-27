import {
  AlertCircleIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  FolderOpenIcon,
  RefreshCwIcon,
  Trash2Icon,
  UploadCloudIcon,
} from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/components/ui/empty"
import type { ResolvedFilesView } from "@/lib/files/file-view-helpers"
export {
  FilesContentSkeleton,
  FilesWorkspaceSkeleton,
} from "@/components/files/files-skeletons"

export function FilesErrorState({
  message,
  isRetrying = false,
  onRetry,
}: Readonly<{
  message: string
  isRetrying?: boolean
  onRetry: () => void
}>) {
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Alert variant="destructive">
          <AlertCircleIcon className="size-4" />
          <AlertTitle>Unable to load files</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3">
            <span>{message}</span>
            <div>
              <Button
                size="sm"
                variant="outline"
                disabled={isRetrying}
                onClick={onRetry}
              >
                <RefreshCwIcon
                  className={
                    isRetrying ? "size-3.5 animate-spin" : "size-3.5"
                  }
                />
                Try again
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )
}

function resolveEmptyDescription(
  activeView: ResolvedFilesView,
  hasActiveFilters: boolean
): string {
  if (hasActiveFilters) {
    return "Try clearing your search query or adjusting the category and visibility filters."
  }
  if (activeView.kind === "trash") {
    return "Soft-deleted files will appear here until retention cleanup."
  }
  if (activeView.kind === "shared") {
    return "Public files shared across your tenant will appear here."
  }
  if (!activeView.canUpload) {
    return "Files associated with this resource will appear here automatically."
  }
  return "Upload images, documents, or zip archives, or drag and drop files right here."
}

export function FilesEmptyState({
  activeView,
  hasActiveFilters,
  onClearFilters,
  onOpenUpload,
}: Readonly<{
  activeView: ResolvedFilesView
  hasActiveFilters: boolean
  onClearFilters: () => void
  onOpenUpload: () => void
}>) {
  const isTrash = activeView.kind === "trash"

  return (
    <div className="flex min-h-[280px] flex-1 items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            {isTrash ? <Trash2Icon /> : <FolderOpenIcon />}
          </EmptyMedia>
          <EmptyTitle>
            {hasActiveFilters && "No matching files"}
            {!hasActiveFilters && isTrash && "Trash is empty"}
            {!hasActiveFilters && !isTrash && `No files in ${activeView.title}`}
          </EmptyTitle>
          <EmptyDescription>
            {resolveEmptyDescription(activeView, hasActiveFilters)}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          {hasActiveFilters && (
            <Button variant="outline" onClick={onClearFilters}>
              Clear filters
            </Button>
          )}
          {!hasActiveFilters && activeView.canUpload && (
            <Button onClick={onOpenUpload} className="gap-2">
              <UploadCloudIcon className="size-4" />
              Upload files
            </Button>
          )}
        </EmptyContent>
      </Empty>
    </div>
  )
}

export function FilesPaginationBar({
  page,
  totalPages,
  totalCount,
  hasPrevious,
  hasNext,
  isFetching = false,
  onPageChange,
}: Readonly<{
  page: number
  totalPages: number
  totalCount: number
  hasPrevious: boolean
  hasNext: boolean
  isFetching?: boolean
  onPageChange: (nextPage: number) => void
}>) {
  if (totalPages <= 1 && !hasPrevious && !hasNext) {
    return null
  }

  return (
    <div className="flex shrink-0 items-center justify-between border-t bg-background px-4 py-2.5 text-xs text-muted-foreground">
      <span>
        Page <strong className="text-foreground">{page}</strong> of{" "}
        <strong className="text-foreground">{Math.max(1, totalPages)}</strong>{" "}
        · {totalCount} total files
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="outline"
          disabled={!hasPrevious || isFetching}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          <ChevronLeftIcon className="size-3.5" />
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!hasNext || isFetching}
          onClick={() => onPageChange(page + 1)}
        >
          Next
          <ChevronRightIcon className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}
