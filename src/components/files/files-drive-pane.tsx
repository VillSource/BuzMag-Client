import * as React from "react"
import { PlusIcon, UploadCloudIcon } from "lucide-react"
import { cn } from "cn"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import { FilesGridView } from "@/components/files/files-grid-view"
import { FilesListView } from "@/components/files/files-list-view"
import { FilesMobileCardList } from "@/components/files/files-mobile-card-list"
import { FilesMobileHeader } from "@/components/files/files-mobile-header"
import { FilesToolbar } from "@/components/files/files-toolbar"
import {
  FilesContentSkeleton,
  FilesEmptyState,
  FilesErrorState,
  FilesPaginationBar,
} from "@/components/files/files-workspace-states"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  formatApiErrorMessage,
  type NormalizedFileAsset,
  type PagedFilesResult,
} from "@/lib/files/file-api-parsers"
import type {
  FilesCategoryFilter,
  FilesSortKey,
  FilesViewMode,
  FilesVisibilityFilter,
  ResolvedFilesView,
} from "@/lib/files/file-view-helpers"

export interface FilesDrivePaneProps {
  isMobile: boolean
  activeView: ResolvedFilesView
  files: NormalizedFileAsset[]
  pagedMeta?: PagedFilesResult
  isLoading: boolean
  isFetching: boolean
  error: unknown
  search: string
  category: FilesCategoryFilter
  visibility: FilesVisibilityFilter
  sort: FilesSortKey
  viewMode: FilesViewMode
  hasActiveFilters: boolean
  selectedFileId?: string
  canMutateFile: (file: NormalizedFileAsset) => boolean
  onBack?: () => void
  onSearchChange: (value: string) => void
  onCategoryChange: (value: FilesCategoryFilter) => void
  onVisibilityChange: (value: FilesVisibilityFilter) => void
  onSortChange: (value: FilesSortKey) => void
  onViewModeChange: (value: FilesViewMode) => void
  onClearFilters: () => void
  onRefresh: () => void
  onPageChange: (page: number) => void
  onOpenUpload: (droppedFiles?: File[]) => void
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

function DriveBodyContent({ props }: { props: FilesDrivePaneProps }) {
  const isTrashView = props.activeView.kind === "trash"
  const showOwnerTypeColumn = props.activeView.kind !== "resource"

  if (props.isLoading) {
    return <FilesContentSkeleton viewMode={props.viewMode} />
  }

  if (props.error) {
    return (
      <FilesErrorState
        message={formatApiErrorMessage(
          props.error,
          "Unable to fetch files from the server."
        )}
        onRetry={props.onRefresh}
      />
    )
  }

  if (props.files.length === 0) {
    return (
      <FilesEmptyState
        activeView={props.activeView}
        hasActiveFilters={props.hasActiveFilters}
        onClearFilters={props.onClearFilters}
        onOpenUpload={() => props.onOpenUpload()}
      />
    )
  }

  const sharedProps = {
    files: props.files,
    selectedFileId: props.selectedFileId,
    showOwnerTypeColumn,
    isTrashView,
    canMutateFile: props.canMutateFile,
    onSelectFile: props.onSelectFile,
    onPreview: props.onPreview,
    onDownload: props.onDownload,
    onInspect: props.onInspect,
    onCopyPublicUrl: props.onCopyPublicUrl,
    onToggleVisibility: props.onToggleVisibility,
    onRequestDelete: props.onRequestDelete,
    onRestore: props.onRestore,
  }

  if (props.viewMode === "grid") {
    return <FilesGridView {...sharedProps} />
  }

  return props.isMobile ? (
    <FilesMobileCardList {...sharedProps} />
  ) : (
    <FilesListView {...sharedProps} />
  )
}

function MobileDrivePane(props: FilesDrivePaneProps) {
  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col bg-muted/15">
      <ScrollArea className="min-h-0 flex-1">
        <div
          className={cn(
            "flex flex-col p-3",
            props.activeView.canUpload ? "pb-24" : "pb-6"
          )}
        >
          <FilesMobileHeader
            activeView={props.activeView}
            visibleCount={props.files.length}
            search={props.search}
            category={props.category}
            visibility={props.visibility}
            sort={props.sort}
            viewMode={props.viewMode}
            isFetching={props.isFetching}
            onBack={() => props.onBack?.()}
            onSearchChange={props.onSearchChange}
            onCategoryChange={props.onCategoryChange}
            onVisibilityChange={props.onVisibilityChange}
            onSortChange={props.onSortChange}
            onViewModeChange={props.onViewModeChange}
            onRefresh={props.onRefresh}
          />

          <DriveBodyContent props={props} />

          {props.pagedMeta && (
            <div className="mt-3">
              <FilesPaginationBar
                {...props.pagedMeta}
                onPageChange={props.onPageChange}
              />
            </div>
          )}
        </div>
      </ScrollArea>

      {props.activeView.canUpload && (
        <Button
          size="icon-lg"
          onClick={() => props.onOpenUpload()}
          aria-label="Upload files"
          className="fixed right-4 bottom-5 z-30 size-14 rounded-2xl shadow-lg"
        >
          <PlusIcon className="size-6" />
        </Button>
      )}
    </div>
  )
}

function DriveDropOverlay({ title }: { title: string }) {
  return (
    <div className="pointer-events-none absolute inset-3 z-20 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary bg-background/90 backdrop-blur-xs">
      <UploadCloudIcon className="size-10 text-primary" />
      <p className="text-sm font-semibold">Drop files to upload to {title}</p>
      <p className="text-xs text-muted-foreground">
        Supports Images, Documents, and ZIP Archives
      </p>
    </div>
  )
}

export function FilesDrivePane(props: FilesDrivePaneProps) {
  const [isDraggingOver, setIsDraggingOver] = React.useState(false)

  if (props.isMobile) {
    return <MobileDrivePane {...props} />
  }

  const canDropUpload = props.activeView.canUpload

  return (
    <div
      className="relative flex h-full min-h-0 flex-1 flex-col bg-muted/15"
      onDragOver={(event) => {
        if (canDropUpload && event.dataTransfer.types.includes("Files")) {
          event.preventDefault()
          setIsDraggingOver(true)
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsDraggingOver(false)
        }
      }}
      onDrop={(event) => {
        if (!canDropUpload) {
          return
        }
        event.preventDefault()
        setIsDraggingOver(false)
        const dropped = Array.from(event.dataTransfer.files)
        if (dropped.length > 0) {
          props.onOpenUpload(dropped)
        }
      }}
    >
      <FilesToolbar
        activeView={props.activeView}
        visibleCount={props.files.length}
        search={props.search}
        category={props.category}
        visibility={props.visibility}
        sort={props.sort}
        viewMode={props.viewMode}
        isFetching={props.isFetching}
        showMobileMenuButton={false}
        onOpenMobileSidebar={() => undefined}
        onSearchChange={props.onSearchChange}
        onCategoryChange={props.onCategoryChange}
        onVisibilityChange={props.onVisibilityChange}
        onSortChange={props.onSortChange}
        onViewModeChange={props.onViewModeChange}
        onRefresh={props.onRefresh}
        onOpenUpload={() => props.onOpenUpload()}
      />

      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4">
          <DriveBodyContent props={props} />
        </div>
      </ScrollArea>

      {props.pagedMeta && (
        <FilesPaginationBar
          {...props.pagedMeta}
          onPageChange={props.onPageChange}
        />
      )}

      {isDraggingOver && <DriveDropOverlay title={props.activeView.title} />}
    </div>
  )
}
