import { describe, expect, it } from "vitest"
import {
  formatApiErrorMessage,
  normalizeFileAsset,
  parseDownloadUrlResponse,
  parsePagedFilesResponse,
  parseUploadUrlResponse,
} from "@/lib/files/file-api-parsers"

describe("file-api-parsers (black-box)", () => {
  describe("normalizeFileAsset", () => {
    it("returns null for non-objects, arrays, and missing or non-string ids", () => {
      expect(normalizeFileAsset(null)).toBeNull()
      expect(normalizeFileAsset(undefined)).toBeNull()
      expect(normalizeFileAsset("string")).toBeNull()
      expect(normalizeFileAsset(123)).toBeNull()
      expect(normalizeFileAsset(true)).toBeNull()
      expect(normalizeFileAsset([])).toBeNull()
      expect(normalizeFileAsset({})).toBeNull()
      expect(normalizeFileAsset({ id: 42 })).toBeNull()
      expect(normalizeFileAsset({ id: null })).toBeNull()
    })

    it("returns null when id is empty or whitespace-only", () => {
      expect(normalizeFileAsset({ id: "" })).toBeNull()
      expect(normalizeFileAsset({ id: "   " })).toBeNull()
    })

    it("preserves valid fields and computes category", () => {
      const result = normalizeFileAsset({
        id: "file-1",
        ownerType: "Chat",
        ownerId: "chan-9",
        originalFileName: "diagram.png",
        contentType: "image/png",
        sizeBytes: 2048,
        visibility: "Public",
        status: "PendingUpload",
        scanStatus: 2,
        createdAtUtc: "2026-06-01T10:00:00Z",
        publicUrl: "https://cdn.example/diagram.png",
        createdByUserId: "user-1",
        deletedOnUtc: null,
        deletedBy: null,
      })

      expect(result).toEqual({
        id: "file-1",
        ownerType: "Chat",
        ownerId: "chan-9",
        originalFileName: "diagram.png",
        contentType: "image/png",
        sizeBytes: 2048,
        visibility: "Public",
        status: "PendingUpload",
        scanStatus: 2,
        createdAtUtc: "2026-06-01T10:00:00Z",
        publicUrl: "https://cdn.example/diagram.png",
        createdByUserId: "user-1",
        deletedOnUtc: null,
        deletedBy: null,
        category: "Image",
      })
    })

    it("applies safe defaults for missing or invalid optional fields", () => {
      const result = normalizeFileAsset({
        id: "file-2",
        ownerId: "   ",
        visibility: "Unknown",
        status: "Unknown",
        sizeBytes: "abc",
        scanStatus: Number.POSITIVE_INFINITY,
        publicUrl: "",
        deletedOnUtc: "  ",
        deletedBy: 123,
      })

      expect(result).toEqual({
        id: "file-2",
        ownerType: "MyFiles",
        ownerId: null,
        originalFileName: "Untitled",
        contentType: "application/octet-stream",
        sizeBytes: 0,
        visibility: "Private",
        status: "Available",
        scanStatus: 0,
        createdAtUtc: "",
        publicUrl: null,
        createdByUserId: "",
        deletedOnUtc: null,
        deletedBy: null,
        category: null,
      })
    })

    it("normalizes whitespace-only originalFileName to Untitled", () => {
      const result = normalizeFileAsset({
        id: "file-3",
        originalFileName: "   ",
      })
      expect(result?.originalFileName).toBe("Untitled")
    })

    it("coerces numeric strings and rejects negative sizeBytes", () => {
      expect(normalizeFileAsset({ id: "file-4", sizeBytes: " 4096 " })?.sizeBytes).toBe(4096)
      expect(normalizeFileAsset({ id: "file-5", sizeBytes: -100 })?.sizeBytes).toBe(0)
    })

    it("preserves Quarantined status", () => {
      expect(normalizeFileAsset({ id: "q-1", status: "Quarantined" })?.status).toBe("Quarantined")
    })
  })

  describe("parsePagedFilesResponse", () => {
    it("handles non-record inputs using fallbacks", () => {
      expect(parsePagedFilesResponse(null, 1, 20)).toEqual({
        items: [],
        page: 1,
        pageSize: 20,
        totalCount: 0,
        totalPages: 1,
        hasNext: false,
        hasPrevious: false,
      })
      expect(parsePagedFilesResponse("bad", 3, 10)).toEqual({
        items: [],
        page: 3,
        pageSize: 10,
        totalCount: 0,
        totalPages: 1,
        hasNext: false,
        hasPrevious: true,
      })
    })

    it("filters invalid items in raw arrays and computes pagination accurately", () => {
      const parsed = parsePagedFilesResponse([{ id: "a" }, null, { noId: true }, { id: "b" }], 1, 1)
      expect(parsed.items.map((i) => i.id)).toEqual(["a", "b"])
      expect(parsed.totalCount).toBe(2)
      expect(parsed.totalPages).toBe(2)
      expect(parsed.hasNext).toBe(true)
      expect(parsed.hasPrevious).toBe(false)
    })

    it("extracts items from items, data, or results wrappers", () => {
      for (const key of ["items", "data", "results"]) {
        const parsed = parsePagedFilesResponse({ [key]: [{ id: "x" }] }, 1, 10)
        expect(parsed.items.map((i) => i.id)).toEqual(["x"])
      }
    })

    it("prefers pageNumber over page and computes totalPages when omitted", () => {
      const parsed = parsePagedFilesResponse(
        {
          items: [{ id: "a" }],
          pageNumber: 2,
          page: 9,
          pageSize: 10,
          totalCount: 21,
        },
        1,
        5
      )
      expect(parsed.page).toBe(2)
      expect(parsed.pageSize).toBe(10)
      expect(parsed.totalCount).toBe(21)
      expect(parsed.totalPages).toBe(3)
      expect(parsed.hasNext).toBe(true)
      expect(parsed.hasPrevious).toBe(true)
    })

    it("guards against zero or negative pageSize during totalPages division", () => {
      const parsed = parsePagedFilesResponse({ items: [], totalCount: 10, pageSize: 0 }, 1, 10)
      expect(parsed.totalPages).toBe(10)
    })

    it("respects explicit boolean hasNext/hasPrevious over computed flags", () => {
      const parsed = parsePagedFilesResponse(
        {
          items: [],
          page: 1,
          pageSize: 10,
          totalCount: 50,
          totalPages: 5,
          hasNext: false,
          hasPrevious: true,
        },
        1,
        10
      )
      expect(parsed.hasNext).toBe(false)
      expect(parsed.hasPrevious).toBe(true)
    })
  })

  describe("parseUploadUrlResponse", () => {
    it("parses primary keys and filters non-string headers", () => {
      const parsed = parseUploadUrlResponse({
        fileId: "f-1",
        uploadUrl: "https://storage.example/put?sig=abc",
        headers: {
          "x-ms-blob-type": "BlockBlob",
          invalidNum: 123,
          invalidNull: null,
        },
      })
      expect(parsed).toEqual({
        fileId: "f-1",
        uploadUrl: "https://storage.example/put?sig=abc",
        headers: { "x-ms-blob-type": "BlockBlob" },
      })
    })

    it("unwraps data envelope and accepts alternate key aliases", () => {
      expect(
        parseUploadUrlResponse({
          data: {
            id: "f-2",
            presignedUrl: "https://storage.example/2",
            requiredHeaders: { "x-test": "yes" },
          },
        })
      ).toEqual({
        fileId: "f-2",
        uploadUrl: "https://storage.example/2",
        headers: { "x-test": "yes" },
      })

      expect(
        parseUploadUrlResponse({
          fileAssetId: "f-3",
          url: "https://storage.example/3",
        })
      ).toEqual({
        fileId: "f-3",
        uploadUrl: "https://storage.example/3",
        headers: {},
      })
    })

    it("throws on malformed or incomplete responses", () => {
      expect(() => parseUploadUrlResponse(null)).toThrow()
      expect(() => parseUploadUrlResponse("bad")).toThrow()
      expect(() => parseUploadUrlResponse([])).toThrow()
      expect(() => parseUploadUrlResponse({ fileId: "f-1" })).toThrow()
      expect(() => parseUploadUrlResponse({ uploadUrl: "https://storage.example/1" })).toThrow()
      expect(() => parseUploadUrlResponse({ fileId: "   ", uploadUrl: "https://x" })).toThrow()
    })
  })

  describe("parseDownloadUrlResponse", () => {
    it("trims plain string responses and returns null for blank strings", () => {
      expect(parseDownloadUrlResponse("  https://cdn.example/a.png  ")).toBe(
        "https://cdn.example/a.png"
      )
      expect(parseDownloadUrlResponse("")).toBeNull()
      expect(parseDownloadUrlResponse("   ")).toBeNull()
    })

    it("extracts url, downloadUrl, or presignedUrl from flat or wrapped objects", () => {
      expect(
        parseDownloadUrlResponse({
          url: "https://a",
          downloadUrl: "https://b",
          presignedUrl: "https://c",
        })
      ).toBe("https://a")
      expect(parseDownloadUrlResponse({ downloadUrl: "https://b" })).toBe("https://b")
      expect(parseDownloadUrlResponse({ data: { presignedUrl: "https://c" } })).toBe("https://c")
    })

    it("trims URLs returned inside object payloads consistently with plain string payloads", () => {
      expect(parseDownloadUrlResponse({ url: "  https://cdn.example/a.png  " })).toBe(
        "https://cdn.example/a.png"
      )
    })

    it("returns null for non-string, empty, or invalid inputs", () => {
      expect(parseDownloadUrlResponse(null)).toBeNull()
      expect(parseDownloadUrlResponse(undefined)).toBeNull()
      expect(parseDownloadUrlResponse(42)).toBeNull()
      expect(parseDownloadUrlResponse([])).toBeNull()
      expect(parseDownloadUrlResponse({})).toBeNull()
      expect(parseDownloadUrlResponse({ url: "   " })).toBeNull()
    })
  })

  describe("formatApiErrorMessage", () => {
    it("returns non-empty Error.message and falls back when blank", () => {
      expect(formatApiErrorMessage(new Error("Timeout"), "Fallback")).toBe("Timeout")
      expect(formatApiErrorMessage(new Error("   "), "Fallback")).toBe("Fallback")
    })

    it("prefers detail > title > message on ProblemDetails-like objects", () => {
      expect(
        formatApiErrorMessage(
          { detail: "Detail msg", title: "Title msg", message: "Msg" },
          "Fallback"
        )
      ).toBe("Detail msg")
      expect(formatApiErrorMessage({ title: "Title msg", message: "Msg" }, "Fallback")).toBe(
        "Title msg"
      )
      expect(formatApiErrorMessage({ message: "Msg" }, "Fallback")).toBe("Msg")
      expect(formatApiErrorMessage({ detail: "  ", title: "Title msg" }, "Fallback")).toBe(
        "Title msg"
      )
    })

    it("returns fallback for unknown error shapes", () => {
      expect(formatApiErrorMessage(null, "Fallback")).toBe("Fallback")
      expect(formatApiErrorMessage(undefined, "Fallback")).toBe("Fallback")
      expect(formatApiErrorMessage(500, "Fallback")).toBe("Fallback")
      expect(formatApiErrorMessage([], "Fallback")).toBe("Fallback")
      expect(formatApiErrorMessage({}, "Fallback")).toBe("Fallback")
    })
  })
})
