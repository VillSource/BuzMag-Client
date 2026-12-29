import { useTranslation as useFilesExtraTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon, UploadCloudIcon } from "lucide-react"
import { cn } from "cn"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import { DriveBodyContent } from "@/components/files/files-drive-body"
import { FilesMobileHeader } from "@/components/files/files-mobile-header"
import { FilesToolbar } from "@/components/files/files-toolbar"
import { FilesPaginationBar } from "@/components/files/files-workspace-states"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/components/ui/toast"
import type { NormalizedFileAsset, PagedFilesResult } from "@/lib/files/file-api-parsers"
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
  isPlaceholderData?: boolean
  error: unknown
  search: string
  category: FilesCategoryFilter
  visibility: FilesVisibilityFilter
  sort: FilesSortKey
  viewMode: FilesViewMode
  hasActiveFilters: boolean
  selectedFileId?: string
  downloadingFileId?: string | null
  restoringFileId?: string | null
  updatingVisibilityFileId?: string | null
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
  onToggleVisibility: (file: NormalizedFileAsset, nextVisibility: VisibilityKey) => void
  onRequestDelete: (file: NormalizedFileAsset) => void
  onRestore: (file: NormalizedFileAsset) => void
}

function useResetScrollOnChange(
  containerRef: React.RefObject<HTMLDivElement | null>,
  resetKey: string
) {
  React.useEffect(() => {
    if (!resetKey) {
      return
    }
    const viewport = containerRef.current?.querySelector<HTMLElement>(
      "[data-slot='scroll-area-viewport']"
    )
    if (viewport) {
      viewport.scrollTop = 0
    }
  }, [containerRef, resetKey])
}

function MobileDrivePane(props: Readonly<FilesDrivePaneProps>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  const scrollContainerRef = React.useRef<HTMLDivElement>(null)
  const resetKey = `${props.activeView.viewId}:${props.pagedMeta?.page ?? 1}:${props.viewMode}:${props.search}:${props.category}:${props.visibility}:${props.sort}`
  useResetScrollOnChange(scrollContainerRef, resetKey)

  return (
    <div className="relative flex h-full min-h-0 flex-1 flex-col bg-muted/15">
      <div className="shrink-0 border-b bg-background px-3 pt-3 pb-1">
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
      </div>

      <div ref={scrollContainerRef} className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <div className={cn("flex flex-col p-3", props.activeView.canUpload ? "pb-24" : "pb-6")}>
            <DriveBodyContent props={props} />

            {props.pagedMeta && (
              <div className="mt-3">
                <FilesPaginationBar
                  {...props.pagedMeta}
                  isFetching={props.isFetching}
                  onPageChange={props.onPageChange}
                />
              </div>
            )}
          </div>
        </ScrollArea>
      </div>

      {props.activeView.canUpload && (
        <Button
          size="icon-lg"
          onClick={() => props.onOpenUpload()}
          aria-label={_filesExtraT("filesExtra.text.k41aca16f90", { defaultValue: "Upload files" })}
          className="fixed right-4 bottom-5 z-30 size-14 rounded-2xl shadow-lg"
        >
          <PlusIcon className="size-6" />
        </Button>
      )}
    </div>
  )
}

function DriveDropOverlay({ title }: Readonly<{ title: string }>) {
  const { t: _filesExtraT } = useFilesExtraTranslation()
  return (
    <div className="pointer-events-none absolute inset-3 z-20 flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-primary bg-background/90 backdrop-blur-xs">
      <UploadCloudIcon className="size-10 text-primary" />
      <p className="text-sm font-semibold">
        {_filesExtraT("filesExtra.dynamic.dropTo", { title })}
      </p>
      <p className="text-xs text-muted-foreground">
        {_filesExtraT("filesExtra.text.kc9b0aaaad0", {
          defaultValue: "Supports Images, Documents, and ZIP Archives",
        })}
      </p>
    </div>
  )
}

export function FilesDrivePane(props: Readonly<FilesDrivePaneProps>) {
  const { t } = useFilesExtraTranslation()
  const [isDraggingOver, setIsDraggingOver] = React.useState(false)
  const scrollContainerRef = React.useRef<HTMLDivElement>(null)
  const resetKey = `${props.activeView.viewId}:${props.pagedMeta?.page ?? 1}:${props.viewMode}:${props.search}:${props.category}:${props.visibility}:${props.sort}`
  useResetScrollOnChange(scrollContainerRef, resetKey)

  if (props.isMobile) {
    return <MobileDrivePane {...props} />
  }

  const canDropUpload = props.activeView.canUpload

  return (
    <div
      className="relative flex h-full min-h-0 flex-1 flex-col bg-muted/15"
      onDragOver={(event) => {
        if (!event.dataTransfer.types.includes("Files")) {
          return
        }
        event.preventDefault()
        if (canDropUpload) {
          setIsDraggingOver(true)
        }
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node | null)) {
          setIsDraggingOver(false)
        }
      }}
      onDrop={(event) => {
        event.preventDefault()
        setIsDraggingOver(false)
        if (!canDropUpload) {
          if (event.dataTransfer.files.length > 0) {
            toast.add({
              type: "info",
              title: t("filesExtra.dynamic.uploadNotAllowed"),
              description: t("filesExtra.dynamic.uploadSwitchFolder"),
            })
          }
          return
        }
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

      <div ref={scrollContainerRef} className="flex min-h-0 flex-1 flex-col">
        <ScrollArea className="min-h-0 flex-1">
          <div className="p-4">
            <DriveBodyContent props={props} />
          </div>
        </ScrollArea>
      </div>

      {props.pagedMeta && (
        <FilesPaginationBar
          {...props.pagedMeta}
          isFetching={props.isFetching}
          onPageChange={props.onPageChange}
        />
      )}

      {isDraggingOver && <DriveDropOverlay title={props.activeView.title} />}
    </div>
  )
}
