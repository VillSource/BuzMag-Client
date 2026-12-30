import { useTranslation } from "react-i18next"
import { cn } from "cn"
import { FilesGridView } from "@/components/files/files-grid-view"
import { FilesListView } from "@/components/files/files-list-view"
import { FilesMobileCardList } from "@/components/files/files-mobile-card-list"
import {
  FilesContentSkeleton,
  FilesEmptyState,
  FilesErrorState,
} from "@/components/files/files-workspace-states"
import type { FilesDrivePaneProps } from "@/components/files/files-drive-pane"
import { formatApiErrorMessage } from "@/lib/files/file-api-parsers"

export function DriveBodyContent({ props }: Readonly<{ props: FilesDrivePaneProps }>) {
  const { t } = useTranslation()
  const isTrashView = props.activeView.kind === "trash"
  const showOwnerTypeColumn = props.activeView.kind !== "resource"

  if (props.isLoading) {
    return <FilesContentSkeleton viewMode={props.viewMode} />
  }

  if (props.error) {
    return (
      <FilesErrorState
        message={formatApiErrorMessage(props.error, t("filesUi.feedback.fetchFailed"))}
        isRetrying={props.isFetching}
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
    isMobile: props.isMobile,
    selectedFileId: props.selectedFileId,
    downloadingFileId: props.downloadingFileId,
    restoringFileId: props.restoringFileId,
    updatingVisibilityFileId: props.updatingVisibilityFileId,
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

  let content = <FilesListView {...sharedProps} />
  if (props.viewMode === "grid") {
    content = <FilesGridView {...sharedProps} />
  } else if (props.isMobile) {
    content = <FilesMobileCardList {...sharedProps} />
  }

  return (
    <div className={cn("transition-opacity duration-150", props.isPlaceholderData && "opacity-60")}>
      {content}
    </div>
  )
}
