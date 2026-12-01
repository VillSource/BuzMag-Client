import * as React from "react"
import type { FileOwnerTypeResource } from "@/adapters/file-owner-type-adapter"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import type { UploadQueueEntry } from "@/components/files/file-upload-queue-item"
import { toast } from "@/components/ui/toast"
import {
  useUploadFilePipelineMutation,
  type UploadFileInput,
} from "@/hooks/use-files-queries"
import { formatApiErrorMessage } from "@/lib/files/file-api-parsers"
import { validateFileForUpload } from "@/lib/files/file-categories"

function buildQueueEntries(files: File[]): UploadQueueEntry[] {
  return files.map((file, idx) => {
    const check = validateFileForUpload(file)
    return {
      id: `${file.name}-${file.size}-${Date.now()}-${idx}`,
      file,
      category: check.category,
      status: check.valid ? "ready" : "invalid",
      progress: 0,
      error: check.error,
    }
  })
}

function resolveDefaultVisibility(
  resources: FileOwnerTypeResource[],
  ownerType: string
): VisibilityKey {
  const matched = resources.find((r) => r.ownerType === ownerType)
  return matched?.defaultVisibility ?? "Private"
}

function notifyUploadSuccess(
  uploadedCount: number,
  ownerType: string,
  visibility: VisibilityKey
) {
  toast.add({
    type: "success",
    title:
      uploadedCount === 1 ? "File uploaded" : `${uploadedCount} files uploaded`,
    description: `Saved to ${ownerType} (${visibility}).`,
  })
}

function isEntryUploadable(entry: UploadQueueEntry): boolean {
  return entry.status === "ready" || entry.status === "error"
}

async function runSingleUpload(options: {
  entry: UploadQueueEntry
  ownerType: string
  ownerId: string | null
  visibility: VisibilityKey
  mutateAsync: (input: UploadFileInput) => Promise<unknown>
  updateEntry: (id: string, patch: Partial<UploadQueueEntry>) => void
}): Promise<boolean> {
  const { entry, ownerType, ownerId, visibility, mutateAsync, updateEntry } =
    options
  try {
    await mutateAsync({
      file: entry.file,
      ownerType,
      ownerId,
      visibility,
      onStageChange: (stage) => updateEntry(entry.id, { status: stage }),
      onProgress: (progress) => updateEntry(entry.id, { progress }),
    })
    updateEntry(entry.id, { status: "done", progress: 100, error: undefined })
    return true
  } catch (error) {
    updateEntry(entry.id, {
      status: "error",
      error: formatApiErrorMessage(error, "Upload failed."),
    })
    return false
  }
}

export interface UseFileUploadQueueOptions {
  resources: FileOwnerTypeResource[]
  defaultOwnerType: string
  ownerId: string | null
  initialFiles?: File[]
  onAllUploaded: () => void
  onUploadComplete?: (ownerType: string) => void
}

export function useFileUploadQueue({
  resources,
  defaultOwnerType,
  ownerId,
  initialFiles,
  onAllUploaded,
  onUploadComplete,
}: UseFileUploadQueueOptions) {
  const { mutateAsync } = useUploadFilePipelineMutation()
  const [ownerType, setOwnerType] = React.useState(defaultOwnerType)
  const [visibility, setVisibility] = React.useState<VisibilityKey>(() =>
    resolveDefaultVisibility(resources, defaultOwnerType)
  )
  const [queue, setQueue] = React.useState<UploadQueueEntry[]>(() =>
    initialFiles && initialFiles.length > 0
      ? buildQueueEntries(initialFiles)
      : []
  )
  const [isUploading, setIsUploading] = React.useState(false)

  const handleOwnerTypeChange = React.useCallback(
    (nextOwner: string) => {
      setOwnerType(nextOwner)
      setVisibility(resolveDefaultVisibility(resources, nextOwner))
    },
    [resources]
  )

  const appendFiles = React.useCallback((fileList: FileList | File[]) => {
    const incoming = Array.from(fileList)
    if (incoming.length > 0) {
      setQueue((prev) => [...prev, ...buildQueueEntries(incoming)])
    }
  }, [])

  const removeEntry = React.useCallback((id: string) => {
    setQueue((prev) => prev.filter((item) => item.id !== id))
  }, [])

  const updateEntry = React.useCallback(
    (id: string, patch: Partial<UploadQueueEntry>) => {
      setQueue((prev) =>
        prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
      )
    },
    []
  )

  const handleUploadAll = React.useCallback(async () => {
    const readyItems = queue.filter(isEntryUploadable)
    if (readyItems.length === 0) {
      return
    }

    setIsUploading(true)
    const results = await Promise.all(
      readyItems.map((entry) =>
        runSingleUpload({
          entry,
          ownerType,
          ownerId,
          visibility,
          mutateAsync,
          updateEntry,
        })
      )
    )
    setIsUploading(false)

    const uploadedCount = results.filter(Boolean).length
    if (uploadedCount > 0) {
      notifyUploadSuccess(uploadedCount, ownerType, visibility)
      onUploadComplete?.(ownerType)
    }
    if (uploadedCount === readyItems.length) {
      onAllUploaded()
    }
  }, [
    mutateAsync,
    onAllUploaded,
    onUploadComplete,
    ownerId,
    ownerType,
    queue,
    updateEntry,
    visibility,
  ])

  return {
    ownerType,
    visibility,
    setVisibility,
    queue,
    isUploading,
    readyCount: queue.filter(isEntryUploadable).length,
    handleOwnerTypeChange,
    appendFiles,
    removeEntry,
    handleUploadAll,
  }
}
