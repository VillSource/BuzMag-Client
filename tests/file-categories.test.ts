import { describe, expect, it } from "vitest"
import {
  getFileExtension,
  resolveFileCategory,
  validateFileForUpload,
} from "../src/lib/files/file-categories"

describe("file upload helpers", () => {
  it("normalizes file extensions and resolves supported categories", () => {
    expect(getFileExtension("Annual-Report.PDF")).toBe(".pdf")
    expect(resolveFileCategory("Annual-Report.PDF")).toBe("Document")
    expect(resolveFileCategory("preview.bin", "image/webp")).toBe("Image")
  })

  it("accepts valid uploads and rejects unsupported or empty files", () => {
    expect(
      validateFileForUpload({ name: "photo.png", size: 1024 } as File)
    ).toMatchObject({ valid: true, category: "Image" })
    expect(
      validateFileForUpload({ name: "payload.exe", size: 1024 } as File)
    ).toMatchObject({ valid: false, category: null })
    expect(
      validateFileForUpload({ name: "empty.pdf", size: 0 } as File)
    ).toMatchObject({ valid: false, category: "Document" })
  })

  it("rejects uploads above their category size limit", () => {
    expect(
      validateFileForUpload({ name: "large.png", size: 10_485_761 } as File)
    ).toMatchObject({ valid: false, category: "Image" })
  })
})