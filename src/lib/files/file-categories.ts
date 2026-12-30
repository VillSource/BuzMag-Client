import i18n from "@/lib/i18n"
export type FileCategoryKey = "Image" | "Document" | "Archive"

export interface FileCategoryConfig {
  key: FileCategoryKey
  label: string
  allowedExtensions: readonly string[]
  maxBytes: number
}

export const FILE_CATEGORIES: Record<FileCategoryKey, FileCategoryConfig> = {
  Image: {
    key: "Image",
    label: "Image",
    allowedExtensions: [".jpg", ".jpeg", ".png", ".webp", ".avif", ".gif", ".ico"],
    maxBytes: 10_485_760,
  },
  Document: {
    key: "Document",
    label: "Document",
    allowedExtensions: [".pdf", ".docx", ".xlsx", ".pptx", ".txt", ".csv"],
    maxBytes: 26_214_400,
  },
  Archive: {
    key: "Archive",
    label: "Archive",
    allowedExtensions: [".zip"],
    maxBytes: 52_428_800,
  },
}

export const FILE_CATEGORY_LIST: readonly FileCategoryConfig[] = [
  FILE_CATEGORIES.Image,
  FILE_CATEGORIES.Document,
  FILE_CATEGORIES.Archive,
]

export const ALL_ALLOWED_EXTENSIONS: readonly string[] = FILE_CATEGORY_LIST.flatMap((cat) => [
  ...cat.allowedExtensions,
])

export const FILE_INPUT_ACCEPT = ALL_ALLOWED_EXTENSIONS.join(",")

const EXTENSION_MIME_MAP: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".ico": "image/x-icon",
  ".pdf": "application/pdf",
  ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ".txt": "text/plain",
  ".csv": "text/csv",
  ".zip": "application/zip",
}

export function getFileExtension(fileName: string): string {
  const basename = fileName.split(/[/\\]/).at(-1) ?? ""
  const lastDot = basename.lastIndexOf(".")
  if (lastDot <= 0 || lastDot === basename.length - 1) {
    return ""
  }
  return basename.slice(lastDot).toLowerCase()
}

const DOCUMENT_MIME_TYPES = new Set(
  FILE_CATEGORIES.Document.allowedExtensions.map((extension) => EXTENSION_MIME_MAP[extension])
)

function normalizeMimeType(contentType: string): string {
  return contentType.split(";")[0].trim().toLowerCase()
}

export function resolveFileCategory(
  fileName: string,
  contentType?: string
): FileCategoryKey | null {
  const ext = getFileExtension(fileName)
  if (ext) {
    const matched = FILE_CATEGORY_LIST.find((cat) => cat.allowedExtensions.includes(ext))
    if (matched) {
      return matched.key
    }
  }
  if (!contentType) {
    return null
  }
  const normalized = normalizeMimeType(contentType)
  if (normalized.startsWith("image/")) {
    return "Image"
  }
  if (normalized === "application/zip" || normalized === "application/x-zip-compressed") {
    return "Archive"
  }
  return DOCUMENT_MIME_TYPES.has(normalized) ? "Document" : null
}

export function inferContentType(file: File): string {
  if (file.type && file.type.trim().length > 0) {
    return file.type
  }
  const ext = getFileExtension(file.name)
  return EXTENSION_MIME_MAP[ext] ?? "application/octet-stream"
}

export function formatFileSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes < 0) {
    return "0 B"
  }
  if (bytes < 1024) {
    return `${bytes} B`
  }
  const units = ["KB", "MB", "GB", "TB"]
  let value = bytes / 1024
  let unitIndex = 0
  while (Math.round(value) >= 1024 && unitIndex < units.length - 1) {
    value /= 1024
    unitIndex += 1
  }
  let digits = 2
  if (value >= 100) {
    digits = 0
  } else if (value >= 10) {
    digits = 1
  }
  return `${value.toFixed(digits)} ${units[unitIndex]}`
}

export interface FileValidationResult {
  valid: boolean
  category: FileCategoryKey | null
  error?: string
}

export function validateFileForUpload(file: File): FileValidationResult {
  const ext = getFileExtension(file.name)
  const category = resolveFileCategory(file.name)
  if (!category) {
    return {
      valid: false,
      category: null,
      error: i18n.t("filesExtra.dynamic.invalidFileType", {
        extension: ext || i18n.t("filesExtra.dynamic.unknown"),
        allowed: ALL_ALLOWED_EXTENSIONS.join(", "),
      }),
    }
  }

  const config = FILE_CATEGORIES[category]
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return {
      valid: false,
      category,
      error: i18n.t("filesExtra.dynamic.emptyFile"),
    }
  }

  if (file.size > config.maxBytes) {
    return {
      valid: false,
      category,
      error: i18n.t("filesExtra.dynamic.fileTooLarge", {
        size: formatFileSize(config.maxBytes),
        category: i18n.t(`filesExtra.dynamic.category.${category}`, { defaultValue: config.label }),
      }),
    }
  }

  return { valid: true, category }
}

export function isInlinePreviewable(fileName: string, contentType: string): boolean {
  const normalized = normalizeMimeType(contentType)
  const ext = getFileExtension(fileName)
  if (normalized.startsWith("image/") || FILE_CATEGORIES.Image.allowedExtensions.includes(ext)) {
    return true
  }
  return normalized === "application/pdf" || ext === ".pdf"
}

export function isImageFile(fileName: string, contentType: string): boolean {
  const ext = getFileExtension(fileName)
  return (
    contentType.toLowerCase().startsWith("image/") ||
    FILE_CATEGORIES.Image.allowedExtensions.includes(ext)
  )
}
