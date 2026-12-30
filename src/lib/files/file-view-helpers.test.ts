import i18n from "@/lib/i18n"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { FileOwnerTypeResource } from "@/adapters/file-owner-type-adapter"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import {
  canMutateFileAsset,
  computeStorageSummary,
  filterAndSortFiles,
  formatFileDate,
  formatFileDateTime,
  formatRelativeFileDate,
  resolveActiveFilesView,
} from "@/lib/files/file-view-helpers"

const RESOURCES: FileOwnerTypeResource[] = [
  {
    ownerType: "MyFiles",
    label: "My Files",
    description: "Personal files",
    allowUpload: true,
    isReadOnly: false,
  } as FileOwnerTypeResource,
  {
    ownerType: "AuditLogs",
    label: "Audit Logs",
    description: "Read-only logs",
    allowUpload: true,
    isReadOnly: true,
  } as FileOwnerTypeResource,
]

function makeAsset(overrides: Partial<NormalizedFileAsset> & { id: string }): NormalizedFileAsset {
  return {
    ownerType: "MyFiles",
    ownerId: null,
    originalFileName: "file.png",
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

describe("file-view-helpers (black-box)", () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  describe("resolveActiveFilesView", () => {
    it("resolves system views all, shared, and trash with expected permissions", () => {
      expect(resolveActiveFilesView("all", RESOURCES)).toMatchObject({
        kind: "all",
        viewId: "all",
        canUpload: false,
        canFilterVisibility: true,
        isReadOnly: false,
      })
      expect(resolveActiveFilesView("shared", RESOURCES)).toMatchObject({
        kind: "shared",
        viewId: "shared",
        canUpload: false,
        canFilterVisibility: false,
        isReadOnly: true,
      })
      expect(resolveActiveFilesView("trash", RESOURCES)).toMatchObject({
        kind: "trash",
        viewId: "trash",
        canUpload: false,
        canFilterVisibility: false,
        isReadOnly: true,
      })
    })

    it("resolves resource views case-insensitively and disables upload when read-only", () => {
      expect(resolveActiveFilesView("myfiles", RESOURCES)).toMatchObject({
        kind: "resource",
        viewId: "MyFiles",
        canUpload: true,
        canFilterVisibility: true,
        isReadOnly: false,
      })
      expect(resolveActiveFilesView("AUDITLOGS", RESOURCES)).toMatchObject({
        kind: "resource",
        viewId: "AuditLogs",
        canUpload: false,
        canFilterVisibility: false,
        isReadOnly: true,
      })
    })

    it("falls back to first resource or 'all' when resources list is empty", () => {
      expect(resolveActiveFilesView("unknown", RESOURCES).viewId).toBe("MyFiles")
      expect(resolveActiveFilesView(undefined, RESOURCES).viewId).toBe("MyFiles")
      expect(resolveActiveFilesView("unknown", []).kind).toBe("all")
      expect(resolveActiveFilesView(undefined, []).kind).toBe("all")
    })
  })

  describe("canMutateFileAsset", () => {
    const editableView = resolveActiveFilesView("MyFiles", RESOURCES)
    const trashView = resolveActiveFilesView("trash", RESOURCES)
    const sharedView = resolveActiveFilesView("shared", RESOURCES)

    it("denies mutation in trash, shared, or read-only views", () => {
      const file = makeAsset({ id: "1" })
      expect(
        canMutateFileAsset({
          file,
          resources: RESOURCES,
          activeView: trashView,
          currentUserId: "user-1",
        })
      ).toBe(false)
      expect(
        canMutateFileAsset({
          file,
          resources: RESOURCES,
          activeView: sharedView,
          currentUserId: "user-1",
        })
      ).toBe(false)
    })

    it("denies mutation when owner resource is missing or read-only", () => {
      expect(
        canMutateFileAsset({
          file: makeAsset({ id: "1", ownerType: "Unknown" }),
          resources: RESOURCES,
          activeView: editableView,
          currentUserId: "user-1",
        })
      ).toBe(false)
      expect(
        canMutateFileAsset({
          file: makeAsset({ id: "2", ownerType: "AuditLogs" }),
          resources: RESOURCES,
          activeView: editableView,
          currentUserId: "user-1",
        })
      ).toBe(false)
    })

    it("enforces owner user matching when both IDs exist", () => {
      const file = makeAsset({ id: "1", createdByUserId: "user-1" })
      expect(
        canMutateFileAsset({
          file,
          resources: RESOURCES,
          activeView: editableView,
          currentUserId: "user-1",
        })
      ).toBe(true)
      expect(
        canMutateFileAsset({
          file,
          resources: RESOURCES,
          activeView: editableView,
          currentUserId: "user-2",
        })
      ).toBe(false)
    })

    it("allows mutation when creator or current user id is omitted", () => {
      expect(
        canMutateFileAsset({
          file: makeAsset({ id: "1", createdByUserId: "" }),
          resources: RESOURCES,
          activeView: editableView,
          currentUserId: "user-2",
        })
      ).toBe(true)
      expect(
        canMutateFileAsset({
          file: makeAsset({ id: "2", createdByUserId: "user-1" }),
          resources: RESOURCES,
          activeView: editableView,
        })
      ).toBe(true)
    })
  })

  describe("filterAndSortFiles", () => {
    const sample = [
      makeAsset({
        id: "1",
        originalFileName: "charlie.pdf",
        contentType: "application/pdf",
        category: "Document",
        ownerType: "MyFiles",
        visibility: "Private",
        sizeBytes: 300,
        createdAtUtc: "2026-01-01T00:00:00Z",
      }),
      makeAsset({
        id: "2",
        originalFileName: "alpha.png",
        contentType: "image/png",
        category: "Image",
        ownerType: "Chat",
        visibility: "Public",
        sizeBytes: 100,
        createdAtUtc: "2026-03-01T00:00:00Z",
      }),
      makeAsset({
        id: "3",
        originalFileName: "bravo.zip",
        contentType: "application/zip",
        category: "Archive",
        ownerType: "MyFiles",
        visibility: "Public",
        sizeBytes: 500,
        createdAtUtc: "invalid-date",
      }),
    ]

    it("sorts by newest, oldest, name-asc, and size-desc without mutating input", () => {
      const ids = (sort: "newest" | "oldest" | "name-asc" | "size-desc") =>
        filterAndSortFiles(sample, {
          search: "",
          category: "all",
          visibility: "all",
          sort,
        }).map((f) => f.id)

      expect(ids("newest")).toEqual(["2", "1", "3"])
      expect(ids("oldest")).toEqual(["3", "1", "2"])
      expect(ids("name-asc")).toEqual(["2", "3", "1"])
      expect(ids("size-desc")).toEqual(["3", "1", "2"])
      expect(sample.map((f) => f.id)).toEqual(["1", "2", "3"])
    })

    it("filters by ownerType, category, visibility, and trimmed case-insensitive search", () => {
      const byOwner = filterAndSortFiles(sample, {
        search: "",
        category: "all",
        visibility: "all",
        sort: "newest",
        ownerType: "chat",
      })
      expect(byOwner.map((f) => f.id)).toEqual(["2"])

      const byCatVis = filterAndSortFiles(sample, {
        search: "   ",
        category: "Archive",
        visibility: "Public",
        sort: "newest",
      })
      expect(byCatVis.map((f) => f.id)).toEqual(["3"])

      const byContentType = filterAndSortFiles(sample, {
        search: "  PDF ",
        category: "all",
        visibility: "all",
        sort: "newest",
      })
      expect(byContentType.map((f) => f.id)).toEqual(["1"])

      const byOwnerSearch = filterAndSortFiles(sample, {
        search: "myfiles",
        category: "all",
        visibility: "all",
        sort: "name-asc",
      })
      expect(byOwnerSearch.map((f) => f.id)).toEqual(["3", "1"])
    })
  })

  describe("computeStorageSummary", () => {
    it("returns zeros for an empty list", () => {
      expect(computeStorageSummary([])).toEqual({
        totalBytes: 0,
        totalCount: 0,
        countsByCategory: { Image: 0, Document: 0, Archive: 0 },
        countsByOwnerType: {},
      })
    })

    it("aggregates totalBytes, totalCount, categories, and owner types", () => {
      const summary = computeStorageSummary([
        makeAsset({ id: "1", sizeBytes: 100, category: "Image", ownerType: "Chat" }),
        makeAsset({ id: "2", sizeBytes: 250, category: "Document", ownerType: "MyFiles" }),
        makeAsset({ id: "3", sizeBytes: 50, category: null, ownerType: "Chat" }),
      ])
      expect(summary).toEqual({
        totalBytes: 400,
        totalCount: 3,
        countsByCategory: { Image: 1, Document: 1, Archive: 0 },
        countsByOwnerType: { Chat: 2, MyFiles: 1 },
      })
    })
  })

  describe("date formatters", () => {
    it("returns em-dash for null, undefined, empty, or invalid ISO strings", () => {
      for (const bad of [null, undefined, "", "not-a-date", "2026-13-45"]) {
        expect(formatFileDate(bad)).toBe("—")
        expect(formatFileDateTime(bad)).toBe("—")
        expect(formatRelativeFileDate(bad)).toBe("—")
      }
    })

    it("formats valid ISO timestamps deterministically", () => {
      vi.useFakeTimers()
      vi.setSystemTime(new Date("2026-06-15T12:00:00Z"))

      expect(formatFileDate("2026-06-13T08:30:00")).toBe("Jun 13, 2026")
      expect(formatFileDateTime("2026-06-13T08:30:00")).toBe("Jun 13, 2026 at 08:30")
      expect(formatRelativeFileDate("2026-06-13T12:00:00Z")).toBe("2 days ago")
    })
  })
})

it("formats Thai file dates with the Gregorian year", async () => {
  await i18n.changeLanguage("th")
  try {
    const value = formatFileDate("2026-06-13T08:30:00")
    expect(value).toContain("2026")
    expect(value).toMatch(/[\u0E00-\u0E7F]/)
    expect(value).not.toContain("2569")
  } finally {
    await i18n.changeLanguage("en")
  }
})
