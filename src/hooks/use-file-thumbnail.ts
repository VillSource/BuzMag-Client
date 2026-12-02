import * as React from "react"
import { useQueryClient, type QueryClient } from "@tanstack/react-query"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import {
  canDisplayFileThumbnail,
  fetchAndWaitForPrivateThumbnail,
  getFreshCachedInlineUrl,
  privateThumbnailQueue,
} from "@/lib/files/thumbnail-load-queue"

interface FileThumbnailEntry {
  url: string | null
  imageLoaded: boolean
  failed: boolean
}

export interface UseFileThumbnailOptions {
  file: NormalizedFileAsset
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

function updateThumbnailEntry(
  prev: Record<string, FileThumbnailEntry>,
  fileId: string,
  patch: Partial<FileThumbnailEntry>
): Record<string, FileThumbnailEntry> {
  const current = prev[fileId]
  return {
    ...prev,
    [fileId]: {
      url: patch.url !== undefined ? patch.url : (current?.url ?? null),
      imageLoaded: patch.imageLoaded ?? current?.imageLoaded ?? false,
      failed: patch.failed ?? current?.failed ?? false,
    },
  }
}

function resolveCachedPrivateUrl(options: {
  queryClient: QueryClient
  fileId: string
  needsPrivateUrl: boolean
  hasShown: boolean
  entry?: FileThumbnailEntry
}): string | null {
  const { queryClient, fileId, needsPrivateUrl, hasShown, entry } = options
  if (!needsPrivateUrl || !hasShown || entry?.url || entry?.failed) {
    return null
  }
  return getFreshCachedInlineUrl(queryClient, fileId)
}

function resolveThumbnailSrc(options: {
  eligible: boolean
  failed: boolean
  publicUrl: string | null
  hasShown: boolean
  privateUrl: string | null
}): string | null {
  const { eligible, failed, publicUrl, hasShown, privateUrl } = options
  if (!eligible || failed) {
    return null
  }
  if (publicUrl) {
    return hasShown ? publicUrl : null
  }
  return privateUrl
}

function resolveThumbnailState(options: {
  eligible: boolean
  publicUrl: string | null
  isVisible: boolean
  hasShown: boolean
  entry?: FileThumbnailEntry
  cachedPrivateUrl: string | null
}) {
  const { eligible, publicUrl, isVisible, hasShown, entry, cachedPrivateUrl } =
    options
  const failed = Boolean(entry?.failed)
  const imageLoaded = Boolean(entry?.imageLoaded)
  const src = resolveThumbnailSrc({
    eligible,
    failed,
    publicUrl,
    hasShown,
    privateUrl: entry?.url ?? cachedPrivateUrl,
  })
  const waitingForImage = isVisible || Boolean(src)
  const isLoading = eligible && !failed && !imageLoaded && waitingForImage

  return { src, imageLoaded, isLoading, hasError: failed }
}

function usePrivateThumbnailQueue(options: {
  queryClient: QueryClient
  fileId: string
  needsPrivateUrl: boolean
  isVisible: boolean
  setEntries: React.Dispatch<
    React.SetStateAction<Record<string, FileThumbnailEntry>>
  >
}) {
  const { queryClient, fileId, needsPrivateUrl, isVisible, setEntries } =
    options
  const settleRef = React.useRef<(() => void) | null>(null)
  const settledFilesRef = React.useRef<Record<string, boolean>>({})

  React.useEffect(() => {
    if (!needsPrivateUrl || !isVisible) {
      return
    }
    if (
      settledFilesRef.current[fileId] ||
      getFreshCachedInlineUrl(queryClient, fileId)
    ) {
      return
    }

    return privateThumbnailQueue.enqueue({
      key: fileId,
      run: (signal) =>
        fetchAndWaitForPrivateThumbnail({
          queryClient,
          fileId,
          signal,
          onResolved: (url) => {
            settledFilesRef.current[fileId] = true
            setEntries((prev) =>
              updateThumbnailEntry(prev, fileId, {
                url,
                imageLoaded: false,
                failed: false,
              })
            )
          },
          onFailed: () => {
            settledFilesRef.current[fileId] = true
            setEntries((prev) =>
              updateThumbnailEntry(prev, fileId, {
                url: null,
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
  }, [fileId, isVisible, needsPrivateUrl, queryClient, setEntries])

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
  isVisible,
  hasBeenVisible,
  isTrashView = false,
}: UseFileThumbnailOptions): UseFileThumbnailResult {
  const queryClient = useQueryClient()
  const [entries, setEntries] = React.useState<
    Record<string, FileThumbnailEntry>
  >({})

  const eligible = canDisplayFileThumbnail(file, isTrashView)
  const needsPrivateUrl = eligible && !file.publicUrl
  const hasShown = isVisible || hasBeenVisible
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

  const { notifySettled, markFailedAndSettle } = usePrivateThumbnailQueue({
    queryClient,
    fileId: file.id,
    needsPrivateUrl,
    isVisible,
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

  const cachedPrivateUrl = resolveCachedPrivateUrl({
    queryClient,
    fileId: file.id,
    needsPrivateUrl,
    hasShown,
    entry,
  })

  const viewState = resolveThumbnailState({
    eligible,
    publicUrl: file.publicUrl,
    isVisible,
    hasShown,
    entry,
    cachedPrivateUrl,
  })

  return {
    ...viewState,
    handleImageLoad,
    handleImageError,
  }
}
