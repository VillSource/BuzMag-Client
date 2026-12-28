import { afterEach, describe, expect, it, vi } from "vitest"
import {
  isAbortError,
  patchFileItemsInRaw,
  resolveUploadedAsset,
  runWithConcurrency,
  stripUrlQuery,
  triggerBrowserDownload,
  uploadBlobToPresignedUrl,
} from "@/lib/files/file-upload-transport"

class MockXMLHttpRequest {
  static readonly instances: MockXMLHttpRequest[] = []
  method = ""
  url = ""
  async = false
  status = 0
  headers: Record<string, string> = {}
  sentBody: unknown = undefined
  aborted = false
  listeners = new Map<string, Array<() => void>>()
  uploadListeners = new Map<
    string,
    Array<(event: { lengthComputable: boolean; loaded: number; total: number }) => void>
  >()

  upload = {
    addEventListener: (
      type: string,
      cb: (event: { lengthComputable: boolean; loaded: number; total: number }) => void
    ) => {
      const list = this.uploadListeners.get(type) ?? []
      list.push(cb)
      this.uploadListeners.set(type, list)
    },
  }

  constructor() {
    MockXMLHttpRequest.instances.push(this)
  }

  open(method: string, url: string, async: boolean): void {
    this.method = method
    this.url = url
    this.async = async
  }

  setRequestHeader(key: string, value: string): void {
    this.headers[key] = value
  }

  addEventListener(type: string, cb: () => void): void {
    const list = this.listeners.get(type) ?? []
    list.push(cb)
    this.listeners.set(type, list)
  }

  send(body: unknown): void {
    this.sentBody = body
  }

  abort(): void {
    this.aborted = true
    this.emit("abort")
  }

  emit(type: string): void {
    for (const cb of this.listeners.get(type) ?? []) {
      cb()
    }
  }

  emitProgress(event: { lengthComputable: boolean; loaded: number; total: number }): void {
    for (const cb of this.uploadListeners.get("progress") ?? []) {
      cb(event)
    }
  }
}

describe("file-upload-transport (black-box)", () => {
  afterEach(() => {
    MockXMLHttpRequest.instances.length = 0
    vi.unstubAllGlobals()
  })

  describe("isAbortError", () => {
    it("returns true for Error with name AbortError", () => {
      const err = new Error("Aborted")
      err.name = "AbortError"
      expect(isAbortError(err)).toBe(true)
    })

    it("returns false for other errors and non-errors", () => {
      expect(isAbortError(new Error("Other"))).toBe(false)
      expect(isAbortError(new TypeError("Bad"))).toBe(false)
      expect(isAbortError({ name: "AbortError" })).toBe(false)
      expect(isAbortError("AbortError")).toBe(false)
      expect(isAbortError(null)).toBe(false)
      expect(isAbortError(undefined)).toBe(false)
    })
  })

  describe("uploadBlobToPresignedUrl", () => {
    it("rejects immediately with AbortError when signal is already aborted", async () => {
      vi.stubGlobal("XMLHttpRequest", MockXMLHttpRequest)
      const controller = new AbortController()
      controller.abort()

      await expect(
        uploadBlobToPresignedUrl({
          uploadUrl: "https://storage.example/upload",
          file: { name: "a.png", size: 10 } as File,
          contentType: "image/png",
          signal: controller.signal,
        })
      ).rejects.toMatchObject({ name: "AbortError" })
      expect(MockXMLHttpRequest.instances).toHaveLength(0)
    })

    it("sends PUT with merged headers, emits progress, and resolves on 2xx", async () => {
      vi.stubGlobal("XMLHttpRequest", MockXMLHttpRequest)
      const progress: number[] = []
      const file = { name: "a.png", size: 100 } as File

      const promise = uploadBlobToPresignedUrl({
        uploadUrl: "https://storage.example/upload",
        file,
        contentType: "image/png",
        headers: { "x-custom": "1", "Content-Type": "image/webp" },
        onProgress: (p) => progress.push(p),
      })

      const xhr = MockXMLHttpRequest.instances[0]
      expect(xhr.method).toBe("PUT")
      expect(xhr.url).toBe("https://storage.example/upload")
      expect(xhr.headers).toEqual({
        "Content-Type": "image/webp",
        "x-custom": "1",
      })
      expect(xhr.sentBody).toBe(file)

      xhr.emitProgress({ lengthComputable: false, loaded: 50, total: 0 })
      xhr.emitProgress({ lengthComputable: true, loaded: 50, total: 100 })
      xhr.emitProgress({ lengthComputable: true, loaded: 150, total: 100 })
      xhr.status = 201
      xhr.emit("load")

      await promise
      expect(progress).toEqual([50, 100, 100])
    })

    it("does not emit NaN progress when total is 0", async () => {
      vi.stubGlobal("XMLHttpRequest", MockXMLHttpRequest)
      const progress: number[] = []

      const promise = uploadBlobToPresignedUrl({
        uploadUrl: "https://storage.example/upload",
        file: { name: "a.png", size: 0 } as File,
        contentType: "image/png",
        onProgress: (p) => progress.push(p),
      })

      const xhr = MockXMLHttpRequest.instances[0]
      xhr.emitProgress({ lengthComputable: true, loaded: 0, total: 0 })
      xhr.status = 200
      xhr.emit("load")

      await promise
      expect(progress.every((p) => Number.isFinite(p))).toBe(true)
    })

    it("rejects on non-2xx HTTP status, network error, and mid-flight abort", async () => {
      vi.stubGlobal("XMLHttpRequest", MockXMLHttpRequest)

      const p1 = uploadBlobToPresignedUrl({
        uploadUrl: "https://storage.example/1",
        file: { name: "a.png", size: 10 } as File,
        contentType: "image/png",
      })
      MockXMLHttpRequest.instances[0].status = 403
      MockXMLHttpRequest.instances[0].emit("load")
      await expect(p1).rejects.toThrow("403")

      const p2 = uploadBlobToPresignedUrl({
        uploadUrl: "https://storage.example/2",
        file: { name: "a.png", size: 10 } as File,
        contentType: "image/png",
      })
      MockXMLHttpRequest.instances[1].emit("error")
      await expect(p2).rejects.toThrow(/network error/i)

      const controller = new AbortController()
      const p3 = uploadBlobToPresignedUrl({
        uploadUrl: "https://storage.example/3",
        file: { name: "a.png", size: 10 } as File,
        contentType: "image/png",
        signal: controller.signal,
      })
      controller.abort()
      expect(MockXMLHttpRequest.instances[2].aborted).toBe(true)
      await expect(p3).rejects.toMatchObject({ name: "AbortError" })
    })
  })

  describe("triggerBrowserDownload", () => {
    it("creates a safe anchor, appends it, clicks it, and removes it", () => {
      const click = vi.fn()
      const remove = vi.fn()
      const append = vi.fn()
      const anchor = {
        href: "",
        download: "",
        rel: "",
        target: "",
        click,
        remove,
      }
      vi.stubGlobal("document", {
        createElement: vi.fn(() => anchor),
        body: { append },
      })

      triggerBrowserDownload("https://cdn.example/file.pdf", "file.pdf")

      expect(anchor.href).toBe("https://cdn.example/file.pdf")
      expect(anchor.download).toBe("file.pdf")
      expect(anchor.rel).toBe("noopener noreferrer")
      expect(anchor.target).toBe("_blank")
      expect(append).toHaveBeenCalledWith(anchor)
      expect(click).toHaveBeenCalledTimes(1)
      expect(remove).toHaveBeenCalledTimes(1)
    })
  })

  describe("runWithConcurrency", () => {
    it("returns empty array for empty input without calling worker", async () => {
      const worker = vi.fn(async (n: number) => n * 2)
      expect(await runWithConcurrency([], 3, worker)).toEqual([])
      expect(worker).not.toHaveBeenCalled()
    })

    it("preserves input ordering and respects max concurrency limit", async () => {
      let active = 0
      let maxActive = 0
      const delays = [40, 10, 30, 5]

      const results = await runWithConcurrency([0, 1, 2, 3], 2, async (index) => {
        active += 1
        maxActive = Math.max(maxActive, active)
        await new Promise((r) => setTimeout(r, delays[index]))
        active -= 1
        return `item-${index}`
      })

      expect(maxActive).toBeLessThanOrEqual(2)
      expect(results).toEqual(["item-0", "item-1", "item-2", "item-3"])
    })

    it("does not silently drop all items when limit is 0 or negative", async () => {
      const worker = vi.fn(async (n: number) => n)
      await expect(runWithConcurrency([1, 2], 0, worker)).rejects.toThrow()
      expect(worker).not.toHaveBeenCalled()
    })
  })

  describe("stripUrlQuery", () => {
    it("strips query string and fragment from full URLs", () => {
      expect(stripUrlQuery("https://cdn.example.com/a/b.png?sig=123#top")).toBe(
        "https://cdn.example.com/a/b.png"
      )
      expect(stripUrlQuery("https://cdn.example.com/a/b.png")).toBe(
        "https://cdn.example.com/a/b.png"
      )
    })

    it("handles relative paths and empty query-only strings", () => {
      expect(stripUrlQuery("/files/doc.pdf?download=1#page=2")).toBe("/files/doc.pdf")
      expect(stripUrlQuery("   ")).toBeNull()
      expect(stripUrlQuery("")).toBeNull()
      expect(stripUrlQuery("?only=query")).toBeNull()
      expect(stripUrlQuery("#onlyhash")).toBeNull()
    })
  })

  describe("resolveUploadedAsset", () => {
    it("uses fallback stripped URL for Public assets missing publicUrl", () => {
      const asset = resolveUploadedAsset(
        { id: "f-1", originalFileName: "a.png" },
        "f-1",
        "https://cdn.example/a.png?token=secret",
        "Public"
      )
      expect(asset).toMatchObject({
        id: "f-1",
        publicUrl: "https://cdn.example/a.png",
      })
    })

    it("keeps publicUrl null for Private assets missing publicUrl", () => {
      const asset = resolveUploadedAsset(
        { id: "f-2", originalFileName: "a.png" },
        "f-2",
        "https://cdn.example/a.png?token=secret",
        "Private"
      )
      expect(asset).toMatchObject({ id: "f-2", publicUrl: null })
    })

    it("preserves server-returned publicUrl even for Private visibility", () => {
      const asset = resolveUploadedAsset(
        { id: "f-3", publicUrl: "https://server.example/p" },
        "f-3",
        "https://upload.example/u?sig=1",
        "Private"
      )
      expect(asset).toMatchObject({
        id: "f-3",
        publicUrl: "https://server.example/p",
      })
    })

    it("falls back to minimal object only for Public when finalized is invalid", () => {
      expect(resolveUploadedAsset(null, "f-4", "https://cdn.example/4?x=1", "Public")).toEqual({
        id: "f-4",
        publicUrl: "https://cdn.example/4",
      })
      expect(resolveUploadedAsset(null, "f-5", "https://cdn.example/5?x=1", "Private")).toBeNull()
      expect(resolveUploadedAsset(null, "f-6", "?only=q", "Public")).toBeNull()
    })
  })

  describe("patchFileItemsInRaw", () => {
    it("removes matching id from arrays without mutating input", () => {
      const input = [{ id: "1" }, { id: "2" }, null]
      const result = patchFileItemsInRaw(input, "1")
      expect(result).toEqual([{ id: "2" }, null])
      expect(input).toHaveLength(3)
    })

    it("removes matching id from items, data, and results wrappers", () => {
      for (const key of ["items", "data", "results"]) {
        const input = { [key]: [{ id: "keep" }, { id: "drop" }], totalCount: 2 }
        const result = patchFileItemsInRaw(input, "drop")
        expect(result).toEqual({ [key]: [{ id: "keep" }], totalCount: 2 })
        expect(input[key] as unknown[]).toHaveLength(2)
      }
    })

    it("returns primitives and unrecognized objects unchanged", () => {
      expect(patchFileItemsInRaw(null, "1")).toBeNull()
      expect(patchFileItemsInRaw(undefined, "1")).toBeUndefined()
      expect(patchFileItemsInRaw("str", "1")).toBe("str")
      const obj = { other: [{ id: "1" }] }
      expect(patchFileItemsInRaw(obj, "1")).toBe(obj)
    })
  })
})
