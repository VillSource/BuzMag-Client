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
import {
  isAbortError,
  runWithConcurrency,
} from "@/lib/files/file-upload-transport"

const MAX_CONCURRENT_UPLOADS = 3

function getFileSignature(file: File): string {
  return `${file.name}:${file.size}:${file.lastModified}`
}

function deduplicateIncomingFiles(
  existing: UploadQueueEntry[],
  incoming: File[]
): { unique: File[]; skipped: number } {
  const seen = new Set(existing.map((item) => getFileSignature(item.file)))
  const unique: File[] = []
  let skipped = 0
  for (const file of incoming) {
    const sig = getFileSignature(file)
    if (seen.has(sig)) {
      skipped += 1
    } else {
      seen.add(sig)
      unique.push(file)
    }
  }
  return { unique, skipped }
}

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
  signal: AbortSignal
  mutateAsync: (input: UploadFileInput) => Promise<unknown>
  updateEntry: (id: string, patch: Partial<UploadQueueEntry>) => void
}): Promise<boolean> {
  const {
    entry,
    ownerType,
    ownerId,
    visibility,
    signal,
    mutateAsync,
    updateEntry,
  } = options
  if (signal.aborted) {
    return false
  }
  updateEntry(entry.id, { progress: 0, error: undefined })
  try {
    await mutateAsync({
      file: entry.file,
      ownerType,
      ownerId,
      visibility,
      signal,
      onStageChange: (stage) => updateEntry(entry.id, { status: stage }),
      onProgress: (progress) => updateEntry(entry.id, { progress }),
    })
    updateEntry(entry.id, { status: "done", progress: 100, error: undefined })
    return true
  } catch (error) {
    if (isAbortError(error) || signal.aborted) {
      updateEntry(entry.id, { status: "ready", progress: 0, error: undefined })
      return false
    }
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

function useQueueItemsState(initialFiles?: File[]) {
  const [queue, setQueue] = React.useState<UploadQueueEntry[]>(() =>
    initialFiles && initialFiles.length > 0
      ? buildQueueEntries(initialFiles)
      : []
  )

  const appendFiles = React.useCallback((fileList: FileList | File[]) => {
    const incoming = Array.from(fileList)
    if (incoming.length === 0) {
      return
    }
    let skippedCount = 0
    setQueue((prev) => {
      const { unique, skipped } = deduplicateIncomingFiles(prev, incoming)
      skippedCount = skipped
      return unique.length > 0 ? [...prev, ...buildQueueEntries(unique)] : prev
    })
    if (skippedCount > 0) {
      toast.add({
        type: "info",
        title:
          skippedCount === 1
            ? "Skipped duplicate file"
            : `Skipped ${skippedCount} duplicate files`,
        description: "Already in the upload queue.",
      })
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

  return { queue, appendFiles, removeEntry, updateEntry }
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
  const { queue, appendFiles, removeEntry, updateEntry } =
    useQueueItemsState(initialFiles)
  const [isUploading, setIsUploading] = React.useState(false)
  const abortControllerRef = React.useRef<AbortController | null>(null)

  React.useEffect(() => () => abortControllerRef.current?.abort(), [])

  const handleOwnerTypeChange = React.useCallback(
    (nextOwner: string) => {
      setOwnerType(nextOwner)
      setVisibility(resolveDefaultVisibility(resources, nextOwner))
    },
    [resources]
  )

  const handleCancelUpload = React.useCallback(() => {
    abortControllerRef.current?.abort()
  }, [])

  const handleUploadAll = React.useCallback(async () => {
    const readyItems = queue.filter(isEntryUploadable)
    if (readyItems.length === 0 || isUploading) {
      return
    }
    const controller = new AbortController()
    abortControllerRef.current = controller
    const hasInvalidItems = queue.some((item) => item.status === "invalid")

    setIsUploading(true)
    const results = await runWithConcurrency(
      readyItems,
      MAX_CONCURRENT_UPLOADS,
      (entry) =>
        runSingleUpload({
          entry,
          ownerType,
          ownerId,
          visibility,
          signal: controller.signal,
          mutateAsync,
          updateEntry,
        })
    )
    abortControllerRef.current = null
    setIsUploading(false)

    const uploadedCount = results.filter(Boolean).length
    if (uploadedCount > 0) {
      notifyUploadSuccess(uploadedCount, ownerType, visibility)
      onUploadComplete?.(ownerType)
    }
    if (!controller.signal.aborted && uploadedCount === readyItems.length && !hasInvalidItems) {
      onAllUploaded()
    }
  }, [isUploading, mutateAsync, onAllUploaded, onUploadComplete, ownerId, ownerType, queue, updateEntry, visibility])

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
    handleCancelUpload,
    handleUploadAll,
  }
}
