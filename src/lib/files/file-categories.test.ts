import { describe, expect, it } from "vitest"
import {
  ALL_ALLOWED_EXTENSIONS,
  FILE_CATEGORIES,
  FILE_CATEGORY_LIST,
  FILE_INPUT_ACCEPT,
  formatFileSize,
  getFileExtension,
  inferContentType,
  isImageFile,
  isInlinePreviewable,
  resolveFileCategory,
  validateFileForUpload,
} from "@/lib/files/file-categories"

function makeFile(name: string, size: number, type = ""): File {
  return { name, size, type } as File
}

describe("file-categories (black-box)", () => {
  describe("constants consistency", () => {
    it("exposes all category extensions in ALL_ALLOWED_EXTENSIONS and FILE_INPUT_ACCEPT", () => {
      const expected = FILE_CATEGORY_LIST.flatMap((c) => [...c.allowedExtensions])
      expect(ALL_ALLOWED_EXTENSIONS).toEqual(expected)
      expect(FILE_INPUT_ACCEPT).toBe(expected.join(","))
      expect(FILE_CATEGORY_LIST).toHaveLength(3)
    })
  })

  describe("getFileExtension", () => {
    it("extracts and lowercases standard extensions", () => {
      expect(getFileExtension("report.pdf")).toBe(".pdf")
      expect(getFileExtension("Annual-Report.PDF")).toBe(".pdf")
      expect(getFileExtension("my.v2.final.DOCX")).toBe(".docx")
      expect(getFileExtension("archive.tar.gz")).toBe(".gz")
      expect(getFileExtension("รายงานประจำปี.PNG")).toBe(".png")
    })

    it("returns empty string for files without an extension", () => {
      expect(getFileExtension("")).toBe("")
      expect(getFileExtension("README")).toBe("")
      expect(getFileExtension(".")).toBe("")
      expect(getFileExtension("..")).toBe("")
      expect(getFileExtension("report.")).toBe("")
    })

    it("handles Unix dotfiles correctly", () => {
      expect(getFileExtension(".gitignore")).toBe("")
      expect(getFileExtension(".env")).toBe("")
      expect(getFileExtension(".config.json")).toBe(".json")
    })

    it("ignores dots inside directory names when the basename has no extension", () => {
      expect(getFileExtension("folder.v1/README")).toBe("")
      expect(getFileExtension("C:\\dir.name\\file")).toBe("")
    })
  })

  describe("resolveFileCategory", () => {
    it("resolves every configured extension case-insensitively", () => {
      for (const config of FILE_CATEGORY_LIST) {
        for (const ext of config.allowedExtensions) {
          expect(resolveFileCategory(`sample${ext}`)).toBe(config.key)
          expect(resolveFileCategory(`SAMPLE${ext.toUpperCase()}`)).toBe(config.key)
        }
      }
    })

    it("falls back to MIME type for images and zip archives", () => {
      expect(resolveFileCategory("blob", "image/webp")).toBe("Image")
      expect(resolveFileCategory("blob", "IMAGE/PNG")).toBe("Image")
      expect(resolveFileCategory("blob", "application/zip")).toBe("Archive")
      expect(resolveFileCategory("blob", "application/x-zip-compressed")).toBe("Archive")
    })

    it("falls back to MIME type for Document MIME types when extension is missing", () => {
      expect(resolveFileCategory("blob", "application/pdf")).toBe("Document")
      expect(resolveFileCategory("blob", "text/plain")).toBe("Document")
      expect(resolveFileCategory("blob", "text/csv")).toBe("Document")
    })

    it("does not classify gzip MIME as an allowed Archive category", () => {
      expect(resolveFileCategory("bundle", "application/gzip")).toBeNull()
    })

    it("prioritizes known extension over conflicting content type", () => {
      expect(resolveFileCategory("photo.png", "application/pdf")).toBe("Image")
    })

    it("returns null for unsupported files without matching MIME", () => {
      expect(resolveFileCategory("malware.exe")).toBeNull()
      expect(resolveFileCategory("video.mp4", "video/mp4")).toBeNull()
      expect(resolveFileCategory("")).toBeNull()
    })
  })

  describe("inferContentType", () => {
    it("prefers explicit non-empty file.type", () => {
      expect(inferContentType(makeFile("a.txt", 10, "text/csv"))).toBe("text/csv")
    })

    it("falls back to extension map when file.type is empty or whitespace", () => {
      expect(inferContentType(makeFile("a.pdf", 10, "   "))).toBe("application/pdf")
      expect(inferContentType(makeFile("PHOTO.JPG", 10))).toBe("image/jpeg")
      expect(inferContentType(makeFile("PHOTO.JPEG", 10))).toBe("image/jpeg")
      expect(inferContentType(makeFile("a.png", 10))).toBe("image/png")
      expect(inferContentType(makeFile("a.webp", 10))).toBe("image/webp")
      expect(inferContentType(makeFile("a.avif", 10))).toBe("image/avif")
      expect(inferContentType(makeFile("a.gif", 10))).toBe("image/gif")
      expect(inferContentType(makeFile("a.ico", 10))).toBe("image/x-icon")
      expect(inferContentType(makeFile("a.docx", 10))).toBe(
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
      )
      expect(inferContentType(makeFile("a.xlsx", 10))).toBe(
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
      )
      expect(inferContentType(makeFile("a.pptx", 10))).toBe(
        "application/vnd.openxmlformats-officedocument.presentationml.presentation"
      )
      expect(inferContentType(makeFile("a.txt", 10))).toBe("text/plain")
      expect(inferContentType(makeFile("a.csv", 10))).toBe("text/csv")
      expect(inferContentType(makeFile("a.zip", 10))).toBe("application/zip")
    })

    it("returns application/octet-stream for unknown or missing extension", () => {
      expect(inferContentType(makeFile("blob.unknown", 10))).toBe("application/octet-stream")
      expect(inferContentType(makeFile("README", 10))).toBe("application/octet-stream")
    })
  })

  describe("formatFileSize", () => {
    it("returns 0 B for negative, NaN, and infinite values", () => {
      expect(formatFileSize(-1)).toBe("0 B")
      expect(formatFileSize(-1024)).toBe("0 B")
      expect(formatFileSize(Number.NaN)).toBe("0 B")
      expect(formatFileSize(Number.POSITIVE_INFINITY)).toBe("0 B")
      expect(formatFileSize(Number.NEGATIVE_INFINITY)).toBe("0 B")
    })

    it("formats byte boundaries accurately", () => {
      expect(formatFileSize(0)).toBe("0 B")
      expect(formatFileSize(1)).toBe("1 B")
      expect(formatFileSize(512)).toBe("512 B")
      expect(formatFileSize(1023)).toBe("1023 B")
    })

    it("formats KB, MB, GB, and TB precision tiers", () => {
      expect(formatFileSize(1024)).toBe("1.00 KB")
      expect(formatFileSize(1024 * 10)).toBe("10.0 KB")
      expect(formatFileSize(1024 * 100)).toBe("100 KB")
      expect(formatFileSize(1024 * 1023)).toBe("1023 KB")
      expect(formatFileSize(1024 ** 2)).toBe("1.00 MB")
      expect(formatFileSize(10 * 1024 ** 2)).toBe("10.0 MB")
      expect(formatFileSize(100 * 1024 ** 2)).toBe("100 MB")
      expect(formatFileSize(1024 ** 3)).toBe("1.00 GB")
      expect(formatFileSize(1024 ** 4)).toBe("1.00 TB")
      expect(formatFileSize(1500 * 1024 ** 4)).toBe("1500 TB")
    })

    it("promotes values that round up to 1024 KB into MB instead of displaying 1024 KB", () => {
      expect(formatFileSize(1024 ** 2 - 1)).toBe("1.00 MB")
    })
  })

  describe("validateFileForUpload", () => {
    it("accepts exact lower (1 byte) and upper (maxBytes) boundaries per category", () => {
      const cases = [
        { name: "a.png", category: "Image" as const },
        { name: "a.pdf", category: "Document" as const },
        { name: "a.zip", category: "Archive" as const },
      ]
      for (const item of cases) {
        const max = FILE_CATEGORIES[item.category].maxBytes
        expect(validateFileForUpload(makeFile(item.name, 1))).toEqual({
          valid: true,
          category: item.category,
        })
        expect(validateFileForUpload(makeFile(item.name, max))).toEqual({
          valid: true,
          category: item.category,
        })
      }
    })

    it("rejects maxBytes + 1 for every category", () => {
      const cases = [
        { name: "a.png", category: "Image" as const },
        { name: "a.pdf", category: "Document" as const },
        { name: "a.zip", category: "Archive" as const },
      ]
      for (const item of cases) {
        const max = FILE_CATEGORIES[item.category].maxBytes
        const result = validateFileForUpload(makeFile(item.name, max + 1))
        expect(result.valid).toBe(false)
        expect(result.category).toBe(item.category)
        expect(result.error).toContain("limit")
      }
    })

    it("rejects empty and negative-sized files while preserving category", () => {
      expect(validateFileForUpload(makeFile("empty.pdf", 0))).toMatchObject({
        valid: false,
        category: "Document",
      })
      expect(validateFileForUpload(makeFile("neg.png", -5))).toMatchObject({
        valid: false,
        category: "Image",
      })
    })

    it("rejects files with NaN size", () => {
      expect(validateFileForUpload(makeFile("corrupt.png", Number.NaN))).toMatchObject({
        valid: false,
        category: "Image",
      })
    })

    it("rejects unsupported extensions including SVG", () => {
      for (const name of ["payload.exe", "vector.svg", "noext", ".hidden", "a."]) {
        const result = validateFileForUpload(makeFile(name, 1024))
        expect(result.valid).toBe(false)
        expect(result.category).toBeNull()
        expect(result.error).toContain("Unsupported file type")
      }
    })
  })

  describe("isInlinePreviewable", () => {
    it("returns true for images and PDFs by extension or MIME", () => {
      expect(isInlinePreviewable("photo.png", "application/octet-stream")).toBe(true)
      expect(isInlinePreviewable("blob", "image/jpeg")).toBe(true)
      expect(isInlinePreviewable("icon.svg", "image/svg+xml")).toBe(true)
      expect(isInlinePreviewable("report.pdf", "application/octet-stream")).toBe(true)
      expect(isInlinePreviewable("blob", "application/pdf")).toBe(true)
      expect(isInlinePreviewable("blob", "APPLICATION/PDF")).toBe(true)
    })

    it("handles PDF MIME type with charset parameter", () => {
      expect(isInlinePreviewable("blob", "application/pdf; charset=utf-8")).toBe(true)
    })

    it("returns false for non-previewable formats", () => {
      expect(
        isInlinePreviewable(
          "doc.docx",
          "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
        )
      ).toBe(false)
      expect(isInlinePreviewable("data.csv", "text/csv")).toBe(false)
      expect(isInlinePreviewable("notes.txt", "text/plain")).toBe(false)
      expect(isInlinePreviewable("pack.zip", "application/zip")).toBe(false)
    })
  })

  describe("isImageFile", () => {
    it("detects images by allowed extension or image/* MIME", () => {
      expect(isImageFile("photo.png", "")).toBe(true)
      expect(isImageFile("PHOTO.AVIF", "application/octet-stream")).toBe(true)
      expect(isImageFile("blob", "image/webp")).toBe(true)
      expect(isImageFile("blob", "IMAGE/JPEG")).toBe(true)
    })

    it("returns false for non-image files", () => {
      expect(isImageFile("doc.pdf", "application/pdf")).toBe(false)
      expect(isImageFile("archive.zip", "application/zip")).toBe(false)
      expect(isImageFile("noext", "")).toBe(false)
    })
  })
})
