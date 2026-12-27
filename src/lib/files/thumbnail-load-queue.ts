import type { QueryClient } from "@tanstack/react-query"
import { getFileDownloadUrl } from "@/api/generated/clients/files/getFileDownloadUrl"
import { getFileDownloadUrlQueryKey } from "@/api/generated/hooks/files/useGetFileDownloadUrl"
import { parseDownloadUrlResponse, type NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { isImageFile } from "@/lib/files/file-categories"
import {
  downscaleThumbnailFromUrl,
  getThumbnailMaxDimension,
  type DownscaledThumbnailResult,
} from "@/lib/files/thumbnail-downscaler"

export const THUMBNAIL_URL_STALE_MS = 60_000
const IMAGE_SETTLE_TIMEOUT_MS = 3_000
const THUMBNAIL_QUEUE_CONCURRENCY = 3

export interface ThumbnailQueueTask {
  key: string
  run: (signal: AbortSignal) => Promise<void>
}

interface InternalQueueEntry {
  token: number
  key: string
  run: (signal: AbortSignal) => Promise<void>
}

export interface ThumbnailLoadQueue {
  enqueue: (task: ThumbnailQueueTask) => () => void
}

export function createThumbnailLoadQueue(
  concurrency = THUMBNAIL_QUEUE_CONCURRENCY
): ThumbnailLoadQueue {
  const pending: InternalQueueEntry[] = []
  const active = new Map<number, AbortController>()
  let nextToken = 1

  const drain = () => {
    while (active.size < concurrency && pending.length > 0) {
      const entry = pending.shift()
      if (!entry) {
        return
      }
      const controller = new AbortController()
      active.set(entry.token, controller)

      void Promise.resolve()
        .then(() => entry.run(controller.signal))
        .catch(() => undefined)
        .finally(() => {
          active.delete(entry.token)
          drain()
        })
    }
  }

  const enqueue = (task: ThumbnailQueueTask): (() => void) => {
    const token = nextToken
    nextToken += 1
    pending.push({ token, key: task.key, run: task.run })
    drain()

    return () => {
      const index = pending.findIndex((item) => item.token === token)
      if (index !== -1) {
        pending.splice(index, 1)
        return
      }
      active.get(token)?.abort()
    }
  }

  return { enqueue }
}

export const privateThumbnailQueue = createThumbnailLoadQueue()

export function canDisplayFileThumbnail(file: NormalizedFileAsset, isTrashView = false): boolean {
  if (!isImageFile(file.originalFileName, file.contentType)) {
    return false
  }
  if (file.publicUrl) {
    return true
  }
  return !isTrashView && file.status === "Available" && !file.deletedOnUtc
}

export function getFreshCachedInlineUrl(queryClient: QueryClient, fileId: string): string | null {
  const queryKey = getFileDownloadUrlQueryKey({
    path: { id: fileId },
    query: { inline: true },
  })
  const queryState = queryClient.getQueryState(queryKey)
  if (queryState?.data === undefined) {
    return null
  }
  if (Date.now() - queryState.dataUpdatedAt >= THUMBNAIL_URL_STALE_MS) {
    return null
  }
  return parseDownloadUrlResponse(queryState.data)
}

function waitForImageSettle(options: {
  signal: AbortSignal
  registerSettle: (finish: (() => void) | null) => void
  onReady: () => void
}): Promise<void> {
  const { signal, registerSettle, onReady } = options

  return new Promise<void>((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) {
        return
      }
      settled = true
      window.clearTimeout(timerId)
      signal.removeEventListener("abort", finish)
      registerSettle(null)
      resolve()
    }
    const timerId = window.setTimeout(finish, IMAGE_SETTLE_TIMEOUT_MS)
    signal.addEventListener("abort", finish, { once: true })
    registerSettle(finish)
    onReady()
  })
}

async function resolveRawThumbnailUrl(options: {
  queryClient: QueryClient
  file: NormalizedFileAsset
  signal: AbortSignal
}): Promise<string | null> {
  const { queryClient, file, signal } = options
  if (file.publicUrl) {
    return file.publicUrl
  }
  const cached = getFreshCachedInlineUrl(queryClient, file.id)
  if (cached) {
    return cached
  }
  const queryKey = getFileDownloadUrlQueryKey({
    path: { id: file.id },
    query: { inline: true },
  })
  const raw = await queryClient.fetchQuery({
    queryKey,
    queryFn: ({ signal: querySignal }) =>
      getFileDownloadUrl({
        path: { id: file.id },
        query: { inline: true },
        signal: signal ?? querySignal,
        throwOnError: true,
      }).unwrap(),
    staleTime: THUMBNAIL_URL_STALE_MS,
    retry: false,
  })
  return parseDownloadUrlResponse(raw)
}

export async function fetchAndWaitForThumbnail(options: {
  queryClient: QueryClient
  file: NormalizedFileAsset
  variant: "grid" | "banner"
  signal: AbortSignal
  onResolved: (result: DownscaledThumbnailResult) => void
  onFailed: () => void
  registerSettle: (finish: (() => void) | null) => void
}): Promise<void> {
  const { queryClient, file, variant, signal, onResolved, onFailed, registerSettle } = options
  if (signal.aborted) {
    return
  }

  let sourceUrl: string | null = null
  try {
    sourceUrl = await resolveRawThumbnailUrl({ queryClient, file, signal })
  } catch {
    if (!signal.aborted) {
      onFailed()
    }
    return
  }

  if (signal.aborted) {
    return
  }
  if (!sourceUrl) {
    onFailed()
    return
  }

  const result = await downscaleThumbnailFromUrl({
    fileId: file.id,
    sourceUrl,
    maxDimension: getThumbnailMaxDimension(variant),
    contentType: file.contentType,
    fileName: file.originalFileName,
    signal,
  })

  if (signal.aborted) {
    return
  }

  await waitForImageSettle({
    signal,
    registerSettle,
    onReady: () => onResolved(result),
  })
}
