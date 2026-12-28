import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  buildThumbnailCacheKey,
  downscaleThumbnailFromUrl,
  getCachedDownscaledThumbnail,
  getThumbnailMaxDimension,
  shouldSkipDownscale,
} from "@/lib/files/thumbnail-downscaler"

describe("thumbnail-downscaler (black-box)", () => {
  let blobCounter = 0
  let revokeSpy: ReturnType<typeof vi.spyOn>
  let createUrlSpy: ReturnType<typeof vi.spyOn>

  beforeEach(() => {
    blobCounter = 0
    createUrlSpy = vi.spyOn(URL, "createObjectURL").mockImplementation(() => {
      blobCounter += 1
      return `blob:mock/${blobCounter}`
    })
    revokeSpy = vi.spyOn(URL, "revokeObjectURL").mockImplementation(() => undefined)
  })

  afterEach(() => {
    createUrlSpy.mockRestore()
    revokeSpy.mockRestore()
    vi.unstubAllGlobals()
  })

  describe("pure helpers", () => {
    it("builds deterministic cache keys from fileId and maxDimension", () => {
      expect(buildThumbnailCacheKey({ fileId: "abc", maxDimension: 480 })).toBe("abc:480")
      expect(buildThumbnailCacheKey({ fileId: "abc", maxDimension: 960 })).toBe("abc:960")
    })

    it("returns expected max dimension per variant", () => {
      expect(getThumbnailMaxDimension("grid")).toBe(480)
      expect(getThumbnailMaxDimension("banner")).toBe(960)
    })

    it("skips SVG and GIF by contentType or fileName case-insensitively", () => {
      expect(shouldSkipDownscale("image/svg+xml", "icon.bin")).toBe(true)
      expect(shouldSkipDownscale("IMAGE/SVG+XML", "icon.bin")).toBe(true)
      expect(shouldSkipDownscale("image/gif", "anim.bin")).toBe(true)
      expect(shouldSkipDownscale("application/octet-stream", "logo.SVG")).toBe(true)
      expect(shouldSkipDownscale("application/octet-stream", "loop.GIF")).toBe(true)
      expect(shouldSkipDownscale("image/png", "photo.png")).toBe(false)
      expect(shouldSkipDownscale("image/png", "my.svg.png")).toBe(false)
    })

    it("returns null on cache miss", () => {
      expect(getCachedDownscaledThumbnail({ fileId: "never-cached", maxDimension: 480 })).toBeNull()
    })
  })

  describe("downscaleThumbnailFromUrl", () => {
    it("skips fetch for SVG and GIF images", async () => {
      const fetchSpy = vi.fn()
      vi.stubGlobal("fetch", fetchSpy)

      const result = await downscaleThumbnailFromUrl({
        fileId: "svg-1",
        sourceUrl: "https://cdn.example/icon.svg",
        maxDimension: 480,
        contentType: "image/svg+xml",
        fileName: "icon.svg",
      })

      expect(result).toEqual({
        src: "https://cdn.example/icon.svg",
        isDownscaled: false,
      })
      expect(fetchSpy).not.toHaveBeenCalled()
    })

    it("falls back cleanly on non-OK HTTP, network rejection, abort, or missing createImageBitmap", async () => {
      const sourceUrl = "https://cdn.example/photo.png"

      vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({ ok: false, blob: async () => new Blob() }))
      )
      expect(
        await downscaleThumbnailFromUrl({
          fileId: "fail-http",
          sourceUrl,
          maxDimension: 480,
          contentType: "image/png",
          fileName: "photo.png",
        })
      ).toEqual({ src: sourceUrl, isDownscaled: false })

      vi.stubGlobal(
        "fetch",
        vi.fn(async () => {
          throw new Error("CORS error")
        })
      )
      expect(
        await downscaleThumbnailFromUrl({
          fileId: "fail-net",
          sourceUrl,
          maxDimension: 480,
          contentType: "image/png",
          fileName: "photo.png",
        })
      ).toEqual({ src: sourceUrl, isDownscaled: false })

      const controller = new AbortController()
      controller.abort()
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({ ok: true, blob: async () => new Blob() }))
      )
      expect(
        await downscaleThumbnailFromUrl({
          fileId: "fail-abort",
          sourceUrl,
          maxDimension: 480,
          contentType: "image/png",
          fileName: "photo.png",
          signal: controller.signal,
        })
      ).toEqual({ src: sourceUrl, isDownscaled: false })

      vi.stubGlobal("createImageBitmap", undefined)
      expect(
        await downscaleThumbnailFromUrl({
          fileId: "fail-no-bitmap",
          sourceUrl,
          maxDimension: 480,
          contentType: "image/png",
          fileName: "photo.png",
        })
      ).toEqual({ src: sourceUrl, isDownscaled: false })
    })

    it("caches small images without resizing and reuses cache on subsequent calls", async () => {
      const close = vi.fn()
      const fetchSpy = vi.fn(async () => ({
        ok: true,
        blob: async () => new Blob(["png"]),
      }))
      vi.stubGlobal("fetch", fetchSpy)
      vi.stubGlobal(
        "createImageBitmap",
        vi.fn(async () => ({ width: 200, height: 100, close }))
      )

      const first = await downscaleThumbnailFromUrl({
        fileId: "small-cached-1",
        sourceUrl: "https://cdn.example/small.png",
        maxDimension: 480,
        contentType: "image/png",
        fileName: "small.png",
      })
      const second = await downscaleThumbnailFromUrl({
        fileId: "small-cached-1",
        sourceUrl: "https://cdn.example/small.png",
        maxDimension: 480,
        contentType: "image/png",
        fileName: "small.png",
      })

      expect(first.isDownscaled).toBe(true)
      expect(second).toEqual(first)
      expect(fetchSpy).toHaveBeenCalledTimes(1)
      expect(close).toHaveBeenCalledTimes(1)
      expect(
        getCachedDownscaledThumbnail({
          fileId: "small-cached-1",
          maxDimension: 480,
        })
      ).toBe(first.src)
    })

    it("downscales large images via OffscreenCanvas preserving aspect ratio and clamping min 1px", async () => {
      const drawImage = vi.fn()
      const convertToBlob = vi.fn(async () => new Blob(["webp"]))
      const close = vi.fn()
      let createdWidth = 0
      let createdHeight = 0

      class MockOffscreenCanvas {
        constructor(width: number, height: number) {
          createdWidth = width
          createdHeight = height
        }
        getContext() {
          return { drawImage }
        }
        convertToBlob = convertToBlob
      }

      vi.stubGlobal("OffscreenCanvas", MockOffscreenCanvas)
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({ ok: true, blob: async () => new Blob(["big"]) }))
      )
      vi.stubGlobal(
        "createImageBitmap",
        vi.fn(async () => ({ width: 10000, height: 1, close }))
      )

      const result = await downscaleThumbnailFromUrl({
        fileId: "large-strip-1",
        sourceUrl: "https://cdn.example/strip.png",
        maxDimension: 480,
        contentType: "image/png",
        fileName: "strip.png",
      })

      expect(result.isDownscaled).toBe(true)
      expect(createdWidth).toBe(480)
      expect(createdHeight).toBe(1)
      expect(drawImage).toHaveBeenCalledTimes(1)
      expect(convertToBlob).toHaveBeenCalledWith({
        type: "image/webp",
        quality: 0.82,
      })
      expect(close).toHaveBeenCalledTimes(1)
    })

    it("falls back to document canvas when OffscreenCanvas is unavailable", async () => {
      const drawImage = vi.fn()
      const close = vi.fn()
      vi.stubGlobal("OffscreenCanvas", undefined)
      vi.stubGlobal("document", {
        createElement: vi.fn(() => ({
          width: 0,
          height: 0,
          getContext: () => ({ drawImage }),
          toBlob: (cb: (b: Blob | null) => void) => cb(new Blob(["webp"])),
        })),
      })
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({ ok: true, blob: async () => new Blob(["big"]) }))
      )
      vi.stubGlobal(
        "createImageBitmap",
        vi.fn(async () => ({ width: 1000, height: 500, close }))
      )

      const result = await downscaleThumbnailFromUrl({
        fileId: "canvas-fallback-1",
        sourceUrl: "https://cdn.example/photo.jpg",
        maxDimension: 480,
        contentType: "image/jpeg",
        fileName: "photo.jpg",
      })

      expect(result.isDownscaled).toBe(true)
      expect(drawImage).toHaveBeenCalledWith(expect.anything(), 0, 0, 480, 240)
      expect(close).toHaveBeenCalledTimes(1)
    })

    it("evicts the least-recently-used entry and revokes its object URL beyond 150 entries", async () => {
      const close = vi.fn()
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => ({ ok: true, blob: async () => new Blob(["img"]) }))
      )
      vi.stubGlobal(
        "createImageBitmap",
        vi.fn(async () => ({ width: 100, height: 100, close }))
      )

      vi.resetModules()
      const fresh = await import("@/lib/files/thumbnail-downscaler")

      await Promise.all(
        Array.from({ length: 151 }, (_, i) =>
          fresh.downscaleThumbnailFromUrl({
            fileId: `lru-${i}`,
            sourceUrl: `https://cdn.example/${i}.png`,
            maxDimension: 480,
            contentType: "image/png",
            fileName: `${i}.png`,
          })
        )
      )

      expect(revokeSpy).toHaveBeenCalledTimes(1)
    })
  })
})
