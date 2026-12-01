import type { QueryClient } from "@tanstack/react-query"
import {
  getFileDownloadUrlQueryKey,
  getFileDownloadUrlQueryOptions,
} from "@/api/generated/hooks/files/useGetFileDownloadUrl"
import {
  parseDownloadUrlResponse,
  type NormalizedFileAsset,
} from "@/lib/files/file-api-parsers"
import { isImageFile } from "@/lib/files/file-categories"

export const THUMBNAIL_URL_STALE_MS = 60_000
const IMAGE_SETTLE_TIMEOUT_MS = 3_000

export interface ThumbnailQueueTask {
  key: string
  run: (signal: AbortSignal) => Promise<void>
}

interface InternalQueueEntry {
  token: number
  key: string
  run: (signal: AbortSignal) => Promise<void>
}

interface ActiveQueueEntry {
  token: number
  controller: AbortController
}

export interface ThumbnailLoadQueue {
  enqueue: (task: ThumbnailQueueTask) => () => void
}

export function createThumbnailLoadQueue(): ThumbnailLoadQueue {
  const pending: InternalQueueEntry[] = []
  let active: ActiveQueueEntry | null = null
  let nextToken = 1

  const drain = () => {
    if (active || pending.length === 0) {
      return
    }
    const entry = pending.shift()
    if (!entry) {
      return
    }
    const controller = new AbortController()
    active = { token: entry.token, controller }

    void Promise.resolve()
      .then(() => entry.run(controller.signal))
      .catch(() => undefined)
      .finally(() => {
        if (active?.token === entry.token) {
          active = null
        }
        drain()
      })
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
      if (active?.token === token) {
        active.controller.abort()
      }
    }
  }

  return { enqueue }
}

export const privateThumbnailQueue = createThumbnailLoadQueue()

export function canDisplayFileThumbnail(
  file: NormalizedFileAsset,
  isTrashView = false
): boolean {
  if (!isImageFile(file.originalFileName, file.contentType)) {
    return false
  }
  if (file.publicUrl) {
    return true
  }
  return !isTrashView && file.status === "Available" && !file.deletedOnUtc
}

export function getFreshCachedInlineUrl(
  queryClient: QueryClient,
  fileId: string
): string | null {
  const queryKey = getFileDownloadUrlQueryKey({
    path: { id: fileId },
    query: { inline: true },
  })
  const queryState = queryClient.getQueryState(queryKey)
  if (!queryState || queryState.data === undefined) {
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

export async function fetchAndWaitForPrivateThumbnail(options: {
  queryClient: QueryClient
  fileId: string
  signal: AbortSignal
  onResolved: (url: string) => void
  onFailed: () => void
  registerSettle: (finish: (() => void) | null) => void
}): Promise<void> {
  const { queryClient, fileId, signal, onResolved, onFailed, registerSettle } =
    options
  if (signal.aborted) {
    return
  }

  let raw: unknown
  try {
    raw = await queryClient.fetchQuery({
      ...getFileDownloadUrlQueryOptions(
        { path: { id: fileId }, query: { inline: true } },
        { signal }
      ),
      staleTime: THUMBNAIL_URL_STALE_MS,
      retry: false,
    })
  } catch {
    if (!signal.aborted) {
      onFailed()
    }
    return
  }

  if (signal.aborted) {
    return
  }

  const url = parseDownloadUrlResponse(raw)
  if (!url) {
    onFailed()
    return
  }

  await waitForImageSettle({
    signal,
    registerSettle,
    onReady: () => onResolved(url),
  })
}
