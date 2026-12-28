import { beforeEach, describe, expect, it, vi } from "vitest"

const mockCompress = vi.hoisted(() => vi.fn())

vi.mock("browser-image-compression", () => ({
  default: mockCompress,
}))

import { compressChatImageForUpload } from "@/lib/chat/chat-image-compression"

function makeFile(name: string, type: string, size = 1000) {
  return new File([new Uint8Array(size)], name, { type, lastModified: 12345 })
}

describe("compressChatImageForUpload (black-box)", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("skips non-images, gif, svg, and ico files without invoking compressor", async () => {
    const files = [
      makeFile("doc.pdf", "application/pdf"),
      makeFile("anim.gif", "image/gif"),
      makeFile("icon.svg", "image/svg+xml"),
      makeFile("favicon.ico", "image/x-icon"),
    ]
    const results = await Promise.all(files.map((file) => compressChatImageForUpload({ file })))
    results.forEach((result, i) => {
      expect(result).toBe(files[i])
    })
    expect(mockCompress).not.toHaveBeenCalled()
  })

  it("returns renamed compressed file when smaller and matches target mime type", async () => {
    const input = makeFile("photo.png", "image/png", 2000)
    const compressed = new Blob([new Uint8Array(500)], { type: "image/webp" })
    mockCompress.mockResolvedValueOnce(compressed)

    const result = await compressChatImageForUpload({ file: input })
    expect(result.name).toBe("photo.webp")
    expect(result.type).toBe("image/webp")
    expect(result.size).toBe(500)
    expect(result.lastModified).toBe(12345)
  })

  it("keeps original file when compressed output is larger or wrong mime type", async () => {
    const input = makeFile("photo.jpg", "image/jpeg", 500)
    mockCompress.mockResolvedValueOnce(new Blob([new Uint8Array(800)], { type: "image/webp" }))
    expect(await compressChatImageForUpload({ file: input })).toBe(input)

    mockCompress.mockResolvedValueOnce(new Blob([new Uint8Array(100)], { type: "image/jpeg" }))
    expect(await compressChatImageForUpload({ file: input })).toBe(input)
  })

  it("rethrows abort errors and falls back to original file on other errors", async () => {
    const input = makeFile("photo.png", "image/png", 1000)
    const abortErr = new Error("aborted")
    abortErr.name = "AbortError"
    mockCompress.mockRejectedValueOnce(abortErr)
    await expect(compressChatImageForUpload({ file: input })).rejects.toThrow("aborted")

    const controller = new AbortController()
    controller.abort()
    mockCompress.mockRejectedValueOnce(new Error("boom"))
    await expect(
      compressChatImageForUpload({ file: input, signal: controller.signal })
    ).rejects.toThrow("boom")

    mockCompress.mockRejectedValueOnce(new Error("encoder crash"))
    expect(await compressChatImageForUpload({ file: input })).toBe(input)
  })
})
