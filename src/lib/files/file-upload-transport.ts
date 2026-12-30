import type { VisibilityKey } from "@/api/generated/types/Visibility"
import { normalizeFileAsset } from "@/lib/files/file-api-parsers"
import i18n from "@/lib/i18n"

export interface PresignedPutUploadOptions {
  uploadUrl: string
  file: File
  contentType: string
  headers?: Record<string, string>
  signal?: AbortSignal
  onProgress?: (percent: number) => void
}

function createAbortError(): Error {
  const error = new Error(i18n.t("filesUi.feedback.uploadAborted"))
  error.name = "AbortError"
  return error
}

export function isAbortError(error: unknown): boolean {
  return error instanceof Error && error.name === "AbortError"
}

export function uploadBlobToPresignedUrl({
  uploadUrl,
  file,
  contentType,
  headers,
  signal,
  onProgress,
}: PresignedPutUploadOptions): Promise<void> {
  if (signal?.aborted) {
    return Promise.reject(createAbortError())
  }

  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest()
    const onAbortSignal = () => xhr.abort()
    const cleanup = () => {
      signal?.removeEventListener("abort", onAbortSignal)
    }

    signal?.addEventListener("abort", onAbortSignal, { once: true })
    xhr.open("PUT", uploadUrl, true)

    const mergedHeaders: Record<string, string> = {
      "Content-Type": contentType,
      ...headers,
    }
    for (const [key, value] of Object.entries(mergedHeaders)) {
      xhr.setRequestHeader(key, value)
    }

    xhr.upload.addEventListener("progress", (event) => {
      if (!event.lengthComputable || event.total <= 0 || !onProgress) {
        return
      }
      const percent = Math.min(100, Math.round((event.loaded / event.total) * 100))
      onProgress(percent)
    })

    xhr.addEventListener("load", () => {
      cleanup()
      if (xhr.status >= 200 && xhr.status < 300) {
        onProgress?.(100)
        resolve()
        return
      }
      reject(new Error(i18n.t("filesUi.feedback.storageUploadHttpError", { status: xhr.status })))
    })

    xhr.addEventListener("error", () => {
      cleanup()
      reject(new Error(i18n.t("filesUi.feedback.storageUploadNetworkError")))
    })

    xhr.addEventListener("abort", () => {
      cleanup()
      reject(createAbortError())
    })

    xhr.send(file)
  })
}

export function triggerBrowserDownload(url: string, fileName: string): void {
  const anchor = document.createElement("a")
  anchor.href = url
  anchor.download = fileName
  anchor.rel = "noopener noreferrer"
  anchor.target = "_blank"
  document.body.append(anchor)
  anchor.click()
  anchor.remove()
}

export async function runWithConcurrency<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>
): Promise<R[]> {
  if (!Number.isInteger(limit) || limit < 1) {
    throw new RangeError("Concurrency limit must be a positive integer.")
  }
  const results: R[] = []
  let nextIndex = 0
  const runNext = async (): Promise<void> => {
    if (nextIndex >= items.length) {
      return
    }
    const current = nextIndex
    nextIndex += 1
    results[current] = await worker(items[current])
    return runNext()
  }
  const count = Math.min(limit, items.length)
  await Promise.all(Array.from({ length: count }, () => runNext()))
  return results
}

export function stripUrlQuery(url: string): string | null {
  try {
    const parsed = new URL(url)
    return `${parsed.origin}${parsed.pathname}`
  } catch {
    const base = url.split(/[?#]/)[0]?.trim()
    return base || null
  }
}

export function resolveUploadedAsset(
  finalized: unknown,
  fileId: string,
  uploadUrl: string,
  visibility: VisibilityKey
) {
  const normalized = normalizeFileAsset(finalized)
  const fallbackUrl = visibility === "Public" ? stripUrlQuery(uploadUrl) : null
  if (normalized) {
    return { ...normalized, publicUrl: normalized.publicUrl ?? fallbackUrl }
  }
  return fallbackUrl ? { id: fileId, publicUrl: fallbackUrl } : null
}

export function patchFileItemsInRaw(raw: unknown, fileId: string): unknown {
  if (Array.isArray(raw)) {
    return raw.filter((item) => (item as { id?: string })?.id !== fileId)
  }
  if (!raw || typeof raw !== "object") {
    return raw
  }
  const obj = raw as Record<string, unknown>
  for (const key of ["items", "data", "results"]) {
    if (Array.isArray(obj[key])) {
      const next = obj[key].filter((item) => (item as { id?: string })?.id !== fileId)
      return { ...obj, [key]: next }
    }
  }
  return raw
}
