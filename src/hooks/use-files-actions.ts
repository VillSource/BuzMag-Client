import * as React from "react"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import { toast } from "@/components/ui/toast"
import {
  useFilesDeleteMutation,
  useFilesDownloadMutation,
  useFilesRestoreMutation,
  useFilesVisibilityMutation,
} from "@/hooks/use-files-queries"
import {
  formatApiErrorMessage,
  type NormalizedFileAsset,
} from "@/lib/files/file-api-parsers"

function showSuccessToast(title: string, description: string) {
  toast.add({ type: "success", title, description })
}

function showErrorToast(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatApiErrorMessage(error, fallback),
  })
}

async function copyPublicFileLink(file: NormalizedFileAsset) {
  if (!file.publicUrl) {
    return
  }
  try {
    await navigator.clipboard.writeText(file.publicUrl)
    showSuccessToast("Public link copied", file.originalFileName)
  } catch {
    toast.add({
      type: "error",
      title: "Could not copy link",
      description: "Clipboard access was denied by the browser.",
    })
  }
}

export interface UseFilesActionsOptions {
  onFileRemoved: (fileId: string) => void
  onFileUpdated: (updated: NormalizedFileAsset) => void
}

export function useFilesActions({
  onFileRemoved,
  onFileUpdated,
}: UseFilesActionsOptions) {
  const visibilityMutation = useFilesVisibilityMutation()
  const deleteMutation = useFilesDeleteMutation()
  const restoreMutation = useFilesRestoreMutation()
  const downloadMutation = useFilesDownloadMutation()

  const handleDownload = React.useCallback(
    (file: NormalizedFileAsset) => {
      downloadMutation.mutate(file, {
        onError: (err) => showErrorToast("Download failed", err, "Unable to download."),
      })
    },
    [downloadMutation]
  )

  const handleCopyPublicUrl = React.useCallback(
    (file: NormalizedFileAsset) => copyPublicFileLink(file),
    []
  )

  const handleToggleVisibility = React.useCallback(
    (file: NormalizedFileAsset, nextVisibility: VisibilityKey) => {
      visibilityMutation.mutate(
        { path: { id: file.id }, body: { visibility: nextVisibility } },
        {
          onSuccess: (dto) => {
            onFileUpdated({ ...file, visibility: dto.visibility, publicUrl: dto.publicUrl })
            showSuccessToast(`File is now ${nextVisibility}`, file.originalFileName)
          },
          onError: (err) =>
            showErrorToast("Visibility update failed", err, "Could not update visibility."),
        }
      )
    },
    [onFileUpdated, visibilityMutation]
  )

  const handleConfirmDelete = React.useCallback(
    (file: NormalizedFileAsset) => {
      deleteMutation.mutate(
        { path: { id: file.id } },
        {
          onSuccess: () => {
            onFileRemoved(file.id)
            showSuccessToast("Moved to Trash", file.originalFileName)
          },
          onError: (err) => showErrorToast("Delete failed", err, "Could not delete file."),
        }
      )
    },
    [deleteMutation, onFileRemoved]
  )

  const handleRestore = React.useCallback(
    (file: NormalizedFileAsset) => {
      restoreMutation.mutate(
        { path: { id: file.id } },
        {
          onSuccess: () => {
            onFileRemoved(file.id)
            showSuccessToast("File restored", file.originalFileName)
          },
          onError: (err) => showErrorToast("Restore failed", err, "Could not restore file."),
        }
      )
    },
    [onFileRemoved, restoreMutation]
  )

  return {
    isUpdatingVisibility: visibilityMutation.isPending,
    isDeleting: deleteMutation.isPending,
    handleDownload,
    handleCopyPublicUrl,
    handleToggleVisibility,
    handleConfirmDelete,
    handleRestore,
  }
}
