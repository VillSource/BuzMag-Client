import { afterEach, describe, expect, it, vi } from "vitest"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { createTestQueryClient } from "@/test/utils"

const mockGetFileDownloadUrl = vi.fn()
vi.mock("@/api/generated/clients/files/getFileDownloadUrl", () => ({
  getFileDownloadUrl: (...args: unknown[]) => mockGetFileDownloadUrl(...args),
}))

import { getFileDownloadUrlQueryKey } from "@/api/generated/hooks/files/useGetFileDownloadUrl"
import {
  THUMBNAIL_URL_STALE_MS,
  canDisplayFileThumbnail,
  createThumbnailLoadQueue,
  fetchAndWaitForThumbnail,
  getFreshCachedInlineUrl,
} from "@/lib/files/thumbnail-load-queue"

function makeAsset(overrides: Partial<NormalizedFileAsset> & { id: string }): NormalizedFileAsset {
  return {
    ownerType: "MyFiles",
    ownerId: null,
    originalFileName: "photo.png",
    contentType: "image/png",
    sizeBytes: 100,
    visibility: "Private",
    status: "Available",
    scanStatus: 0,
    createdAtUtc: "2026-06-15T12:00:00Z",
    publicUrl: null,
    createdByUserId: "user-1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Image",
    ...overrides,
  }
}

describe("thumbnail-load-queue (black-box)", () => {
  afterEach(() => {
    vi.useRealTimers()
    vi.unstubAllGlobals()
    mockGetFileDownloadUrl.mockReset()
  })

  describe("canDisplayFileThumbnail", () => {
    it("returns false for non-image files even with publicUrl", () => {
      expect(
        canDisplayFileThumbnail(
          makeAsset({
            id: "1",
            originalFileName: "doc.pdf",
            contentType: "application/pdf",
            publicUrl: "https://cdn.example/doc.pdf",
          })
        )
      ).toBe(false)
    })

    it("returns true for image files with publicUrl", () => {
      expect(
        canDisplayFileThumbnail(
          makeAsset({
            id: "2",
            publicUrl: "https://cdn.example/photo.png",
            status: "PendingUpload",
          })
        )
      ).toBe(true)
    })

    it("requires non-trash, Available status, and not soft-deleted for private images", () => {
      expect(canDisplayFileThumbnail(makeAsset({ id: "3" }), false)).toBe(true)
      expect(canDisplayFileThumbnail(makeAsset({ id: "3" }), true)).toBe(false)
      expect(canDisplayFileThumbnail(makeAsset({ id: "4", status: "PendingUpload" }), false)).toBe(
        false
      )
      expect(canDisplayFileThumbnail(makeAsset({ id: "5", status: "Quarantined" }), false)).toBe(
        false
      )
      expect(
        canDisplayFileThumbnail(makeAsset({ id: "6", deletedOnUtc: "2026-06-15T00:00:00Z" }), false)
      ).toBe(false)
    })
  })

  describe("createThumbnailLoadQueue", () => {
    it("enforces max concurrency and executes pending tasks in FIFO order", async () => {
      const queue = createThumbnailLoadQueue(2)
      const started: string[] = []
      const resolvers = new Map<string, () => void>()
      let active = 0
      let maxActive = 0

      const enqueue = (key: string) =>
        queue.enqueue({
          key,
          run: () =>
            new Promise<void>((resolve) => {
              started.push(key)
              active += 1
              maxActive = Math.max(maxActive, active)
              resolvers.set(key, () => {
                active -= 1
                resolve()
              })
            }),
        })

      enqueue("t1")
      enqueue("t2")
      enqueue("t3")
      enqueue("t4")

      await Promise.resolve()
      expect(started).toEqual(["t1", "t2"])
      expect(maxActive).toBe(2)

      resolvers.get("t1")?.()
      await new Promise((r) => setTimeout(r, 10))
      expect(started).toEqual(["t1", "t2", "t3"])

      resolvers.get("t2")?.()
      resolvers.get("t3")?.()
      await new Promise((r) => setTimeout(r, 10))
      expect(started).toEqual(["t1", "t2", "t3", "t4"])
      resolvers.get("t4")?.()
    })

    it("cancels pending tasks before execution and aborts active tasks", async () => {
      const queue = createThumbnailLoadQueue(1)
      let activeAborted = false
      let releaseFirst: (() => void) | undefined
      const secondRun = vi.fn(async () => undefined)
      const thirdRun = vi.fn(async () => undefined)

      const cancelFirst = queue.enqueue({
        key: "first",
        run: (signal) =>
          new Promise<void>((resolve) => {
            signal.addEventListener("abort", () => {
              activeAborted = true
              resolve()
            })
            releaseFirst = resolve
          }),
      })
      const cancelSecond = queue.enqueue({ key: "second", run: secondRun })
      queue.enqueue({ key: "third", run: thirdRun })

      await Promise.resolve()
      cancelSecond()
      cancelSecond() // idempotent
      cancelFirst()
      releaseFirst?.()

      await new Promise((r) => setTimeout(r, 20))
      expect(activeAborted).toBe(true)
      expect(secondRun).not.toHaveBeenCalled()
      expect(thirdRun).toHaveBeenCalledTimes(1)
    })

    it("continues draining queue even when a task throws", async () => {
      const queue = createThumbnailLoadQueue(1)
      const afterError = vi.fn(async () => undefined)

      queue.enqueue({
        key: "boom",
        run: async () => {
          throw new Error("boom")
        },
      })
      queue.enqueue({ key: "ok", run: afterError })

      await new Promise((r) => setTimeout(r, 20))
      expect(afterError).toHaveBeenCalledTimes(1)
    })
  })

  describe("getFreshCachedInlineUrl", () => {
    it("returns null when missing or expired at exact THUMBNAIL_URL_STALE_MS boundary", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2026-06-15T12:00:00Z"))
      const queryClient = createTestQueryClient()
      const fileId = "f-1"
      const queryKey = getFileDownloadUrlQueryKey({
        path: { id: fileId },
        query: { inline: true },
      })

      expect(getFreshCachedInlineUrl(queryClient, fileId)).toBeNull()

      queryClient.setQueryData(queryKey, { url: "https://cdn.example/f-1.png" })
      expect(getFreshCachedInlineUrl(queryClient, fileId)).toBe("https://cdn.example/f-1.png")

      vi.advanceTimersByTime(THUMBNAIL_URL_STALE_MS - 1)
      expect(getFreshCachedInlineUrl(queryClient, fileId)).toBe("https://cdn.example/f-1.png")

      vi.advanceTimersByTime(1)
      expect(getFreshCachedInlineUrl(queryClient, fileId)).toBeNull()
    })
  })

  describe("fetchAndWaitForThumbnail", () => {
    it("returns immediately when signal is already aborted", async () => {
      const controller = new AbortController()
      controller.abort()
      const onResolved = vi.fn()
      const onFailed = vi.fn()

      await fetchAndWaitForThumbnail({
        queryClient: createTestQueryClient(),
        file: makeAsset({ id: "a-1", publicUrl: "https://cdn.example/a.gif" }),
        variant: "grid",
        signal: controller.signal,
        onResolved,
        onFailed,
        registerSettle: vi.fn(),
      })

      expect(onResolved).not.toHaveBeenCalled()
      expect(onFailed).not.toHaveBeenCalled()
    })

    it("resolves public SVG/GIF thumbnail and waits until settle callback is triggered", async () => {
      vi.stubGlobal("window", globalThis)
      const controller = new AbortController()
      const onResolved = vi.fn()
      const onFailed = vi.fn()
      let settleFn: (() => void) | null = null

      const promise = fetchAndWaitForThumbnail({
        queryClient: createTestQueryClient(),
        file: makeAsset({
          id: "pub-1",
          originalFileName: "anim.gif",
          contentType: "image/gif",
          publicUrl: "https://cdn.example/anim.gif",
        }),
        variant: "grid",
        signal: controller.signal,
        onResolved,
        onFailed,
        registerSettle: (fn) => {
          settleFn = fn
        },
      })

      await vi.waitFor(() => expect(onResolved).toHaveBeenCalledTimes(1))
      expect(onResolved).toHaveBeenCalledWith({
        src: "https://cdn.example/anim.gif",
        isDownscaled: false,
      })
      expect(onFailed).not.toHaveBeenCalled()
      expect(settleFn).toBeTypeOf("function")
      settleFn?.()
      await promise
    })

    it("fetches download URL via QueryClient for private uncached files", async () => {
      vi.stubGlobal("window", globalThis)
      mockGetFileDownloadUrl.mockReturnValue({
        unwrap: vi.fn(async () => ({ url: "https://signed.example/priv.gif" })),
      })

      const controller = new AbortController()
      const onResolved = vi.fn()
      const onFailed = vi.fn()

      const promise = fetchAndWaitForThumbnail({
        queryClient: createTestQueryClient(),
        file: makeAsset({
          id: "priv-1",
          originalFileName: "priv.gif",
          contentType: "image/gif",
          publicUrl: null,
        }),
        variant: "banner",
        signal: controller.signal,
        onResolved,
        onFailed,
        registerSettle: (fn) => {
          fn?.()
        },
      })

      await promise
      expect(onFailed).not.toHaveBeenCalled()
      expect(onResolved).toHaveBeenCalledWith({
        src: "https://signed.example/priv.gif",
        isDownscaled: false,
      })
    })
  })
})
