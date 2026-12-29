import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
export { FilesContentSkeleton, FilesWorkspaceSkeleton } from "@/components/files/files-skeletons"

export function FilesErrorState({
  message,
  isRetrying = false,
  onRetry,
}: Readonly<{
  message: string
  isRetrying?: boolean
  onRetry: () => void
}>) {
  const { t } = useTranslation()
  return (
    <div className="flex flex-1 items-center justify-center p-6">
      <div className="w-full max-w-md">
        <Alert variant="destructive">
          <AlertCircleIcon className="size-4" />
          <AlertTitle>{t("files.loadError")}</AlertTitle>
          <AlertDescription className="mt-2 flex flex-col gap-3">
            <span>{message}</span>
            <div>
              <Button size="sm" variant="outline" disabled={isRetrying} onClick={onRetry}>
                <RefreshCwIcon className={isRetrying ? "size-3.5 animate-spin" : "size-3.5"} />
                {t("files.tryAgain")}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    </div>
  )
}

function resolveEmptyDescription(activeView: ResolvedFilesView, hasActiveFilters: boolean): string {
  if (hasActiveFilters) {
    return "files.emptyFiltered"
  }
  if (activeView.kind === "trash") {
    return "files.emptyTrash"
  }
  if (activeView.kind === "shared") {
    return "files.emptyShared"
  }
  if (!activeView.canUpload) {
    return "files.emptyResource"
  }
  return "files.emptyUpload"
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
  const { t } = useTranslation()
  const isTrash = activeView.kind === "trash"

  return (
    <div className="flex min-h-[280px] flex-1 items-center justify-center p-6">
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">{isTrash ? <Trash2Icon /> : <FolderOpenIcon />}</EmptyMedia>
          <EmptyTitle>
            {hasActiveFilters && t("files.noMatching")}
            {!hasActiveFilters && isTrash && t("files.trashEmpty")}
            {!hasActiveFilters && !isTrash && t("files.noFilesIn", { title: activeView.title })}
          </EmptyTitle>
          <EmptyDescription>
            {t(resolveEmptyDescription(activeView, hasActiveFilters))}
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>
          {hasActiveFilters && (
            <Button variant="outline" onClick={onClearFilters}>
              {t("files.clearFilters")}
            </Button>
          )}
          {!hasActiveFilters && activeView.canUpload && (
            <Button onClick={onOpenUpload} className="gap-2">
              <UploadCloudIcon className="size-4" />
              {t("files.uploadFiles")}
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
  const { t } = useTranslation()
  if (totalPages <= 1 && !hasPrevious && !hasNext) {
    return null
  }

  return (
    <div className="flex shrink-0 items-center justify-between border-t bg-background px-4 py-2.5 text-xs text-muted-foreground">
      <span>
        {t("files.pagination", { page, totalPages: Math.max(1, totalPages), count: totalCount })}
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          size="sm"
          variant="outline"
          disabled={!hasPrevious || isFetching}
          onClick={() => onPageChange(Math.max(1, page - 1))}
        >
          <ChevronLeftIcon className="size-3.5" />
          {t("files.previous")}
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!hasNext || isFetching}
          onClick={() => onPageChange(page + 1)}
        >
          {t("files.next")}
          <ChevronRightIcon className="size-3.5" />
        </Button>
      </div>
    </div>
  )
}
