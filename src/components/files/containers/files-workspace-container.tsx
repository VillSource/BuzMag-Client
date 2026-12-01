import { FileDeleteDialog } from "@/components/files/file-delete-dialog"
import { FileDetailsSheet } from "@/components/files/file-details-sheet"
import { FilePreviewDialog } from "@/components/files/file-preview-dialog"
import { FileUploadDialog } from "@/components/files/file-upload-dialog"
import { FilesDrivePane } from "@/components/files/files-drive-pane"
import { FilesResourceSidebar } from "@/components/files/files-resource-sidebar"
import { FilesWorkspaceSkeleton } from "@/components/files/files-workspace-states"
import { useImmersiveMobileShell } from "@/components/shell/shell-chrome-context"
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable"
import {
  useFilesWorkspace,
  type FilesWorkspaceState,
} from "@/hooks/use-files-workspace"
import { useIsMobile } from "@/hooks/use-mobile"

export interface FilesWorkspaceContainerProps {
  view?: string
}

function FilesWorkspaceOverlays({
  state,
  isMobile,
}: {
  state: FilesWorkspaceState
  isMobile: boolean
}) {
  const isTrashView = state.activeView.kind === "trash"
  const canMutateInspected = Boolean(
    state.inspectedFile && state.canMutateFile(state.inspectedFile)
  )

  return (
    <>
      <FileUploadDialog
        isMobile={isMobile}
        open={state.uploadDialogOpen}
        resources={state.uploadableResources}
        defaultOwnerType={state.defaultUploadOwnerType}
        ownerId={state.currentUserId}
        initialFiles={state.droppedFiles}
        onOpenChange={state.setUploadDialogOpen}
      />

      <FilePreviewDialog
        file={state.previewFile}
        onOpenChange={(open) => {
          if (!open) {
            state.setPreviewFile(null)
          }
        }}
        onDownload={state.handleDownload}
      />

      <FileDetailsSheet
        isMobile={isMobile}
        file={state.inspectedFile}
        isTrashView={isTrashView}
        canMutate={canMutateInspected}
        isUpdatingVisibility={state.isUpdatingVisibility}
        onOpenChange={(open) => {
          if (!open) {
            state.setInspectedFile(null)
          }
        }}
        onPreview={state.setPreviewFile}
        onDownload={state.handleDownload}
        onCopyPublicUrl={(file) => void state.handleCopyPublicUrl(file)}
        onToggleVisibility={state.handleToggleVisibility}
        onRequestDelete={state.setDeleteTarget}
        onRestore={state.handleRestore}
      />

      <FileDeleteDialog
        file={state.deleteTarget}
        isPending={state.isDeleting}
        onOpenChange={(open) => {
          if (!open) {
            state.setDeleteTarget(null)
          }
        }}
        onConfirmDelete={state.handleConfirmDelete}
      />
    </>
  )
}

function buildDrivePane(state: FilesWorkspaceState, isMobile: boolean) {
  return (
    <FilesDrivePane
      isMobile={isMobile}
      activeView={state.activeView}
      files={state.visibleFiles}
      pagedMeta={state.activeQuery.data}
      isLoading={state.activeQuery.isLoading}
      isFetching={state.activeQuery.isFetching}
      error={state.activeQuery.error}
      search={state.search}
      category={state.category}
      visibility={state.visibility}
      sort={state.sort}
      viewMode={state.viewMode}
      hasActiveFilters={state.hasActiveFilters}
      selectedFileId={state.selectedFileId}
      canMutateFile={state.canMutateFile}
      onBack={isMobile ? state.handleBackToResources : undefined}
      onSearchChange={state.setSearch}
      onCategoryChange={state.setCategory}
      onVisibilityChange={state.setVisibility}
      onSortChange={state.setSort}
      onViewModeChange={state.setViewMode}
      onClearFilters={state.handleClearFilters}
      onRefresh={() => void state.activeQuery.refetch()}
      onPageChange={state.setPage}
      onOpenUpload={state.handleOpenUpload}
      onSelectFile={(file) => state.setSelectedFileId(file.id)}
      onPreview={state.setPreviewFile}
      onDownload={state.handleDownload}
      onInspect={state.setInspectedFile}
      onCopyPublicUrl={(file) => void state.handleCopyPublicUrl(file)}
      onToggleVisibility={state.handleToggleVisibility}
      onRequestDelete={state.setDeleteTarget}
      onRestore={state.handleRestore}
    />
  )
}

export function FilesWorkspaceContainer({
  view,
}: FilesWorkspaceContainerProps) {
  const isMobile = useIsMobile()
  const state = useFilesWorkspace(view)
  useImmersiveMobileShell(isMobile && Boolean(view))

  if (state.ownerTypesLoading) {
    return <FilesWorkspaceSkeleton />
  }

  if (isMobile) {
    return (
      <>
        {view ? (
          buildDrivePane(state, true)
        ) : (
          <FilesResourceSidebar
            resources={state.resources}
            activeViewId={undefined}
            storageSummary={state.storageSummary}
            onSelectView={state.handleSelectView}
          />
        )}
        <FilesWorkspaceOverlays state={state} isMobile />
      </>
    )
  }

  return (
    <>
      <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
        <ResizablePanel defaultSize={270} minSize={220} maxSize={360}>
          <FilesResourceSidebar
            resources={state.resources}
            activeViewId={state.activeView.viewId}
            storageSummary={state.storageSummary}
            onSelectView={state.handleSelectView}
          />
        </ResizablePanel>

        <ResizableHandle withHandle />

        <ResizablePanel>
          <div
            key={state.activeView.viewId}
            className="flex h-full min-h-0 flex-1 flex-col animate-in fade-in-0 duration-200"
          >
            {buildDrivePane(state, false)}
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>

      <FilesWorkspaceOverlays state={state} isMobile={false} />
    </>
  )
}
