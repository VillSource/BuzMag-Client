import { describe, expect, it, vi } from "vitest"

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))

import {
  CHAT_CHANNEL_OWNER_TYPE,
  mergeFileAssetMetadata,
  resolveAttachmentMetadata,
  toPreviewableFileAsset,
} from "@/hooks/use-chat-attachment-download"
import type { NormalizedChatAttachment } from "@/lib/chat/chat-types"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"

function makeAsset(overrides: Partial<NormalizedFileAsset> = {}): NormalizedFileAsset {
  return {
    id: "asset-1",
    ownerType: "ChatChannel",
    ownerId: "chan-1",
    originalFileName: "server-report.pdf",
    contentType: "application/pdf",
    sizeBytes: 4096,
    visibility: "Private",
    status: "Available",
    scanStatus: 0,
    createdAtUtc: "2026-01-01T00:00:00Z",
    publicUrl: "https://cdn.example.com/server-report.pdf",
    createdByUserId: "user-1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Document",
    ...overrides,
  }
}

function makeAttachment(
  overrides: Partial<NormalizedChatAttachment> = {}
): NormalizedChatAttachment {
  return {
    id: "att-1",
    fileAssetId: "asset-99",
    originalFileName: "diagram.png",
    contentType: "image/png",
    sizeBytes: 1024,
    url: "https://cdn.example.com/diagram.png",
    ...overrides,
  }
}

describe("CHAT_CHANNEL_OWNER_TYPE", () => {
  it("equals the canonical ChatChannel owner type string", () => {
    expect(CHAT_CHANNEL_OWNER_TYPE).toBe("ChatChannel")
  })
})

describe("mergeFileAssetMetadata", () => {
  const fallback = {
    fileName: "local.pdf",
    contentType: "application/pdf",
    sizeBytes: 2048,
  }

  it("returns fallback values when asset is undefined or null", () => {
    expect(mergeFileAssetMetadata(fallback)).toEqual(fallback)
    expect(mergeFileAssetMetadata(fallback, null)).toEqual(fallback)
  })

  it("prefers concrete server asset metadata over fallback", () => {
    const merged = mergeFileAssetMetadata(fallback, makeAsset())
    expect(merged).toEqual({
      fileName: "server-report.pdf",
      contentType: "application/pdf",
      sizeBytes: 4096,
    })
  })

  it("keeps fallback when server uses placeholder filename or generic mime or non-positive size", () => {
    const merged = mergeFileAssetMetadata(
      fallback,
      makeAsset({
        originalFileName: "Untitled",
        contentType: "application/octet-stream",
        sizeBytes: 0,
      })
    )
    expect(merged).toEqual(fallback)
  })

  it("keeps fallback for empty filename, negative size, and NaN size", () => {
    const merged = mergeFileAssetMetadata(
      fallback,
      makeAsset({
        originalFileName: "",
        contentType: "",
        sizeBytes: Number.NaN,
      })
    )
    expect(merged).toEqual(fallback)

    const neg = mergeFileAssetMetadata(fallback, makeAsset({ sizeBytes: -512 }))
    expect(neg.sizeBytes).toBe(2048)
  })

  it("does not mutate fallback or asset inputs", () => {
    const localCopy = { ...fallback }
    const asset = makeAsset()
    const assetCopy = { ...asset }
    mergeFileAssetMetadata(localCopy, asset)
    expect(localCopy).toEqual(fallback)
    expect(asset).toEqual(assetCopy)
  })

  it("keeps fallback when server fileName is whitespace-only", () => {
    const merged = mergeFileAssetMetadata(fallback, makeAsset({ originalFileName: "   " }))
    expect(merged.fileName).toBe("local.pdf")
  })

  it("keeps fallback when server contentType is whitespace-only or uppercase generic octet-stream", () => {
    const ws = mergeFileAssetMetadata(fallback, makeAsset({ contentType: "   " }))
    expect(ws.contentType).toBe("application/pdf")

    const upper = mergeFileAssetMetadata(
      fallback,
      makeAsset({ contentType: "APPLICATION/OCTET-STREAM" })
    )
    expect(upper.contentType).toBe("application/pdf")
  })

  it("keeps fallback when server sizeBytes is Infinity", () => {
    const merged = mergeFileAssetMetadata(
      fallback,
      makeAsset({ sizeBytes: Number.POSITIVE_INFINITY })
    )
    expect(merged.sizeBytes).toBe(2048)
  })
})

describe("resolveAttachmentMetadata", () => {
  it("falls back to attachment fields when serverAsset is absent", () => {
    const att = makeAttachment()
    expect(resolveAttachmentMetadata(att)).toEqual({
      fileName: "diagram.png",
      contentType: "image/png",
      sizeBytes: 1024,
    })
  })

  it("overrides attachment fields with valid serverAsset fields", () => {
    const att = makeAttachment({
      originalFileName: "Untitled",
      contentType: "application/octet-stream",
      sizeBytes: 0,
    })
    expect(resolveAttachmentMetadata(att, makeAsset())).toEqual({
      fileName: "server-report.pdf",
      contentType: "application/pdf",
      sizeBytes: 4096,
    })
  })
})

describe("toPreviewableFileAsset", () => {
  it("uses fileAssetId when present and sets ChatChannel owner metadata", () => {
    const result = toPreviewableFileAsset(makeAttachment(), "chan-42")
    expect(result.id).toBe("asset-99")
    expect(result.ownerType).toBe("ChatChannel")
    expect(result.ownerId).toBe("chan-42")
    expect(result.originalFileName).toBe("diagram.png")
    expect(result.contentType).toBe("image/png")
    expect(result.sizeBytes).toBe(1024)
    expect(result.publicUrl).toBe("https://cdn.example.com/diagram.png")
    expect(result.category).toBe("Image")
    expect(result.visibility).toBe("Private")
    expect(result.status).toBe("Available")
  })

  it("falls back to attachment id when fileAssetId is null or undefined", () => {
    expect(toPreviewableFileAsset(makeAttachment({ fileAssetId: null }), "c1").id).toBe("att-1")
    expect(toPreviewableFileAsset(makeAttachment({ fileAssetId: undefined }), "c1").id).toBe(
      "att-1"
    )
  })

  it("falls back to attachment id when fileAssetId is empty or whitespace-only", () => {
    expect(toPreviewableFileAsset(makeAttachment({ fileAssetId: "" }), "c1").id).toBe("att-1")
    expect(toPreviewableFileAsset(makeAttachment({ fileAssetId: "   " }), "c1").id).toBe("att-1")
  })

  it("rejects non-http(s) URLs such as javascript:, data:, and relative paths", () => {
    expect(
      toPreviewableFileAsset(makeAttachment({ url: "javascript:alert(1)" }), "c1").publicUrl
    ).toBeNull()
    expect(
      toPreviewableFileAsset(
        makeAttachment({ url: "data:text/html,<script>alert(1)</script>" }),
        "c1"
      ).publicUrl
    ).toBeNull()
    expect(
      toPreviewableFileAsset(makeAttachment({ url: "/api/v1/files/1" }), "c1").publicUrl
    ).toBeNull()
  })

  it("accepts uppercase HTTPS URLs", () => {
    const url = "HTTPS://CDN.EXAMPLE.COM/FILE.PNG"
    expect(toPreviewableFileAsset(makeAttachment({ url }), "c1").publicUrl).toBe(url)
  })
})
