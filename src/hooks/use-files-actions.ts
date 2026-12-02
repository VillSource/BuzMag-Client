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

function usePerFileActionHandlers(options: UseFilesActionsOptions) {
  const { onFileUpdated } = options
  const visibilityMutation = useFilesVisibilityMutation()
  const deleteMutation = useFilesDeleteMutation()
  const restoreMutation = useFilesRestoreMutation()
  const downloadMutation = useFilesDownloadMutation()

  const [pending, setPending] = React.useState<{
    download: string | null
    restore: string | null
    visibility: string | null
    delete: string | null
  }>({ download: null, restore: null, visibility: null, delete: null })

  const setPendingField = React.useCallback(
    (key: "download" | "restore" | "visibility" | "delete", id: string | null, matchId?: string) => {
      setPending((prev) => {
        if (matchId && prev[key] !== matchId) {
          return prev
        }
        return { ...prev, [key]: id }
      })
    },
    []
  )

  const handleDownload = React.useCallback(
    (file: NormalizedFileAsset) => {
      if (pending.download === file.id) {
        return
      }
      setPendingField("download", file.id)
      downloadMutation.mutate(file, {
        onSettled: () => setPendingField("download", null, file.id),
        onError: (err) =>
          showErrorToast("Download failed", err, "Unable to download."),
      })
    },
    [downloadMutation, pending.download, setPendingField]
  )

  const handleToggleVisibility = React.useCallback(
    (file: NormalizedFileAsset, nextVisibility: VisibilityKey) => {
      if (pending.visibility === file.id) {
        return
      }
      setPendingField("visibility", file.id)
      visibilityMutation.mutate(
        { path: { id: file.id }, body: { visibility: nextVisibility } },
        {
          onSettled: () => setPendingField("visibility", null, file.id),
          onSuccess: (dto) => {
            onFileUpdated({
              ...file,
              visibility: dto.visibility,
              publicUrl: dto.publicUrl,
            })
            showSuccessToast(`File is now ${nextVisibility}`, file.originalFileName)
          },
          onError: (err) =>
            showErrorToast("Visibility update failed", err, "Could not update visibility."),
        }
      )
    },
    [onFileUpdated, pending.visibility, setPendingField, visibilityMutation]
  )

  return {
    pending,
    setPendingField,
    deleteMutation,
    restoreMutation,
    isUpdatingVisibility: visibilityMutation.isPending,
    isDeleting: deleteMutation.isPending,
    isRestoring: restoreMutation.isPending,
    isDownloading: downloadMutation.isPending,
    handleDownload,
    handleToggleVisibility,
  }
}

export function useFilesActions(options: UseFilesActionsOptions) {
  const { onFileRemoved } = options
  const core = usePerFileActionHandlers(options)

  const handleCopyPublicUrl = React.useCallback(
    (file: NormalizedFileAsset) => copyPublicFileLink(file),
    []
  )

  const handleConfirmDelete = React.useCallback(
    (file: NormalizedFileAsset) => {
      if (core.pending.delete === file.id) {
        return
      }
      core.setPendingField("delete", file.id)
      core.deleteMutation.mutate(
        { path: { id: file.id } },
        {
          onSettled: () => core.setPendingField("delete", null, file.id),
          onSuccess: () => {
            onFileRemoved(file.id)
            showSuccessToast("Moved to Trash", file.originalFileName)
          },
          onError: (err) =>
            showErrorToast("Delete failed", err, "Could not delete file."),
        }
      )
    },
    [core, onFileRemoved]
  )

  const handleRestore = React.useCallback(
    (file: NormalizedFileAsset) => {
      if (core.pending.restore === file.id) {
        return
      }
      core.setPendingField("restore", file.id)
      core.restoreMutation.mutate(
        { path: { id: file.id } },
        {
          onSettled: () => core.setPendingField("restore", null, file.id),
          onSuccess: () => {
            onFileRemoved(file.id)
            showSuccessToast("File restored", file.originalFileName)
          },
          onError: (err) =>
            showErrorToast("Restore failed", err, "Could not restore file."),
        }
      )
    },
    [core, onFileRemoved]
  )

  return {
    isUpdatingVisibility: core.isUpdatingVisibility,
    isDeleting: core.isDeleting,
    isRestoring: core.isRestoring,
    isDownloading: core.isDownloading,
    downloadingFileId: core.pending.download,
    restoringFileId: core.pending.restore,
    updatingVisibilityFileId: core.pending.visibility,
    deletingFileId: core.pending.delete,
    handleDownload: core.handleDownload,
    handleCopyPublicUrl,
    handleToggleVisibility: core.handleToggleVisibility,
    handleConfirmDelete,
    handleRestore,
  }
}
