import * as React from "react"
import { useQueryClient, type QueryClient } from "@tanstack/react-query"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import {
  getCachedDownscaledThumbnail,
  getThumbnailMaxDimension,
} from "@/lib/files/thumbnail-downscaler"
import {
  canDisplayFileThumbnail,
  fetchAndWaitForThumbnail,
  privateThumbnailQueue,
} from "@/lib/files/thumbnail-load-queue"

interface FileThumbnailEntry {
  url: string | null
  isDownscaled: boolean
  imageLoaded: boolean
  failed: boolean
}

export interface UseFileThumbnailOptions {
  file: NormalizedFileAsset
  variant?: "grid" | "banner"
  isVisible: boolean
  hasBeenVisible: boolean
  isTrashView?: boolean
}

export interface UseFileThumbnailResult {
  src: string | null
  imageLoaded: boolean
  isLoading: boolean
  hasError: boolean
  handleImageLoad: () => void
  handleImageError: () => void
}

const DEFAULT_THUMBNAIL_ENTRY: FileThumbnailEntry = {
  url: null,
  isDownscaled: false,
  imageLoaded: false,
  failed: false,
}

function updateThumbnailEntry(
  prev: Record<string, FileThumbnailEntry>,
  fileId: string,
  patch: Partial<FileThumbnailEntry>
): Record<string, FileThumbnailEntry> {
  const current = prev[fileId] ?? DEFAULT_THUMBNAIL_ENTRY
  return {
    ...prev,
    [fileId]: { ...current, ...patch },
  }
}

function resolveThumbnailState(options: {
  eligible: boolean
  isVisible: boolean
  entry?: FileThumbnailEntry
  cachedDownscaledUrl: string | null
}) {
  const {
    eligible,
    isVisible,
    entry = DEFAULT_THUMBNAIL_ENTRY,
    cachedDownscaledUrl,
  } = options
  if (!eligible || entry.failed) {
    return {
      src: null,
      imageLoaded: false,
      isLoading: false,
      hasError: entry.failed,
    }
  }

  const canKeepMounted = isVisible || entry.isDownscaled || Boolean(cachedDownscaledUrl)
  const src = canKeepMounted ? (entry.url ?? cachedDownscaledUrl) : null
  if (!src) {
    return { src: null, imageLoaded: false, isLoading: isVisible, hasError: false }
  }

  return {
    src,
    imageLoaded: entry.imageLoaded,
    isLoading: !entry.imageLoaded,
    hasError: false,
  }
}

function useThumbnailLoadQueue(options: {
  queryClient: QueryClient
  file: NormalizedFileAsset
  variant: "grid" | "banner"
  eligible: boolean
  isVisible: boolean
  cachedDownscaledUrl: string | null
  setEntries: React.Dispatch<
    React.SetStateAction<Record<string, FileThumbnailEntry>>
  >
}) {
  const {
    queryClient,
    file,
    variant,
    eligible,
    isVisible,
    cachedDownscaledUrl,
    setEntries,
  } = options
  const settleRef = React.useRef<(() => void) | null>(null)
  const settledFilesRef = React.useRef<Record<string, boolean>>({})

  React.useEffect(() => {
    if (!eligible || !isVisible || cachedDownscaledUrl) {
      return
    }
    if (settledFilesRef.current[file.id]) {
      return
    }

    return privateThumbnailQueue.enqueue({
      key: `${file.id}:${variant}`,
      run: (signal) =>
        fetchAndWaitForThumbnail({
          queryClient,
          file,
          variant,
          signal,
          onResolved: (result) => {
            settledFilesRef.current[file.id] = true
            setEntries((prev) =>
              updateThumbnailEntry(prev, file.id, {
                url: result.src,
                isDownscaled: result.isDownscaled,
                imageLoaded: false,
                failed: false,
              })
            )
          },
          onFailed: () => {
            settledFilesRef.current[file.id] = true
            setEntries((prev) =>
              updateThumbnailEntry(prev, file.id, {
                url: null,
                isDownscaled: false,
                imageLoaded: false,
                failed: true,
              })
            )
          },
          registerSettle: (finish) => {
            settleRef.current = finish
          },
        }),
    })
  }, [cachedDownscaledUrl, eligible, file, isVisible, queryClient, setEntries, variant])

  const notifySettled = React.useCallback(() => {
    settleRef.current?.()
  }, [])

  const markFailedAndSettle = React.useCallback((id: string) => {
    settledFilesRef.current[id] = true
    settleRef.current?.()
  }, [])

  return { notifySettled, markFailedAndSettle }
}

export function useFileThumbnail({
  file,
  variant = "grid",
  isVisible,
  isTrashView = false,
}: UseFileThumbnailOptions): UseFileThumbnailResult {
  const queryClient = useQueryClient()
  const [entries, setEntries] = React.useState<
    Record<string, FileThumbnailEntry>
  >({})

  const eligible = canDisplayFileThumbnail(file, isTrashView)
  const entry = entries[file.id]
  const prevPublicUrlRef = React.useRef(file.publicUrl)

  React.useEffect(() => {
    if (file.publicUrl && file.publicUrl !== prevPublicUrlRef.current) {
      setEntries((prev) =>
        prev[file.id]?.failed
          ? updateThumbnailEntry(prev, file.id, {
              failed: false,
              imageLoaded: false,
            })
          : prev
      )
    }
    prevPublicUrlRef.current = file.publicUrl
  }, [file.id, file.publicUrl])

  const cachedDownscaledUrl = eligible
    ? getCachedDownscaledThumbnail({
        fileId: file.id,
        maxDimension: getThumbnailMaxDimension(variant),
      })
    : null

  const { notifySettled, markFailedAndSettle } = useThumbnailLoadQueue({
    queryClient,
    file,
    variant,
    eligible,
    isVisible,
    cachedDownscaledUrl,
    setEntries,
  })

  const handleImageLoad = React.useCallback(() => {
    setEntries((prev) =>
      prev[file.id]?.imageLoaded
        ? prev
        : updateThumbnailEntry(prev, file.id, {
            imageLoaded: true,
            failed: false,
          })
    )
    notifySettled()
  }, [file.id, notifySettled])

  const handleImageError = React.useCallback(() => {
    setEntries((prev) =>
      updateThumbnailEntry(prev, file.id, { imageLoaded: false, failed: true })
    )
    markFailedAndSettle(file.id)
  }, [file.id, markFailedAndSettle])

  const viewState = resolveThumbnailState({
    eligible,
    isVisible,
    entry,
    cachedDownscaledUrl,
  })

  return {
    ...viewState,
    handleImageLoad,
    handleImageError,
  }
}
