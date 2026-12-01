import type { FileAssetDto } from "@/api/generated/types/FileAssetDto"
import type { FileAssetStatusKey } from "@/api/generated/types/FileAssetStatus"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import {
  resolveFileCategory,
  type FileCategoryKey,
} from "@/lib/files/file-categories"

export interface NormalizedFileAsset {
  id: string
  ownerType: string
  ownerId: string | null
  originalFileName: string
  contentType: string
  sizeBytes: number
  visibility: VisibilityKey
  status: FileAssetStatusKey
  scanStatus: number
  createdAtUtc: string
  publicUrl: string | null
  createdByUserId: string
  deletedOnUtc: string | null
  deletedBy: string | null
  category: FileCategoryKey | null
}

export interface PagedFilesResult {
  items: NormalizedFileAsset[]
  page: number
  pageSize: number
  totalCount: number
  totalPages: number
  hasNext: boolean
  hasPrevious: boolean
}

export interface ParsedUploadUrlResult {
  fileId: string
  uploadUrl: string
  headers: Record<string, string>
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function toNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const parsed = Number(value)
    if (Number.isFinite(parsed)) {
      return parsed
    }
  }
  return fallback
}

function toStringOrNull(value: unknown): string | null {
  return typeof value === "string" && value.trim().length > 0 ? value : null
}

function toStringOrEmpty(value: unknown): string {
  return typeof value === "string" ? value : ""
}

function normalizeVisibility(value: unknown): VisibilityKey {
  return value === "Public" ? "Public" : "Private"
}

function normalizeStatus(value: unknown): FileAssetStatusKey {
  if (value === "PendingUpload" || value === "Quarantined") {
    return value
  }
  return "Available"
}

export function normalizeFileAsset(raw: unknown): NormalizedFileAsset | null {
  if (!isRecord(raw) || typeof raw.id !== "string") {
    return null
  }
  const dto = raw as Partial<FileAssetDto>
  const originalFileName = toStringOrEmpty(dto.originalFileName) || "Untitled"
  const contentType = toStringOrEmpty(dto.contentType) || "application/octet-stream"

  return {
    id: raw.id,
    ownerType: toStringOrEmpty(dto.ownerType) || "MyFiles",
    ownerId: toStringOrNull(dto.ownerId),
    originalFileName,
    contentType,
    sizeBytes: toNumber(dto.sizeBytes, 0),
    visibility: normalizeVisibility(dto.visibility),
    status: normalizeStatus(dto.status),
    scanStatus: toNumber(dto.scanStatus, 0),
    createdAtUtc: toStringOrEmpty(dto.createdAtUtc),
    publicUrl: toStringOrNull(dto.publicUrl),
    createdByUserId: toStringOrEmpty(dto.createdByUserId),
    deletedOnUtc: toStringOrNull(dto.deletedOnUtc),
    deletedBy: toStringOrNull(dto.deletedBy),
    category: resolveFileCategory(originalFileName, contentType),
  }
}

function extractRawList(raw: unknown): unknown[] {
  if (Array.isArray(raw)) {
    return raw
  }
  if (!isRecord(raw)) {
    return []
  }
  if (Array.isArray(raw.items)) {
    return raw.items
  }
  if (Array.isArray(raw.data)) {
    return raw.data
  }
  if (Array.isArray(raw.results)) {
    return raw.results
  }
  return []
}

export function parsePagedFilesResponse(
  raw: unknown,
  fallbackPage: number,
  fallbackPageSize: number
): PagedFilesResult {
  const items = extractRawList(raw)
    .map(normalizeFileAsset)
    .filter((item): item is NormalizedFileAsset => item !== null)

  if (!isRecord(raw)) {
    return {
      items,
      page: fallbackPage,
      pageSize: fallbackPageSize,
      totalCount: items.length,
      totalPages: 1,
      hasNext: false,
      hasPrevious: fallbackPage > 1,
    }
  }

  const page = toNumber(raw.pageNumber ?? raw.page, fallbackPage)
  const pageSize = toNumber(raw.pageSize, fallbackPageSize)
  const totalCount = toNumber(raw.totalCount, items.length)
  const computedPages = Math.max(1, Math.ceil(totalCount / Math.max(1, pageSize)))
  const totalPages = toNumber(raw.totalPages, computedPages)
  const hasNext =
    typeof raw.hasNext === "boolean" ? raw.hasNext : page < totalPages
  const hasPrevious =
    typeof raw.hasPrevious === "boolean" ? raw.hasPrevious : page > 1

  return {
    items,
    page,
    pageSize,
    totalCount,
    totalPages,
    hasNext,
    hasPrevious,
  }
}

function extractHeaders(raw: Record<string, unknown>): Record<string, string> {
  const candidate = raw.headers ?? raw.requiredHeaders
  if (!isRecord(candidate)) {
    return {}
  }
  const result: Record<string, string> = {}
  for (const [key, value] of Object.entries(candidate)) {
    if (typeof value === "string") {
      result[key] = value
    }
  }
  return result
}

export function parseUploadUrlResponse(raw: unknown): ParsedUploadUrlResult {
  const unwrapped = isRecord(raw) && isRecord(raw.data) ? raw.data : raw
  if (!isRecord(unwrapped)) {
    throw new Error("Unexpected upload URL response format from server.")
  }

  const fileId =
    toStringOrNull(unwrapped.fileId) ??
    toStringOrNull(unwrapped.id) ??
    toStringOrNull(unwrapped.fileAssetId)
  const uploadUrl =
    toStringOrNull(unwrapped.uploadUrl) ??
    toStringOrNull(unwrapped.presignedUrl) ??
    toStringOrNull(unwrapped.url)

  if (!fileId || !uploadUrl) {
    throw new Error("Upload URL response did not include fileId and uploadUrl.")
  }

  return {
    fileId,
    uploadUrl,
    headers: extractHeaders(unwrapped),
  }
}

export function parseDownloadUrlResponse(raw: unknown): string | null {
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw.trim()
  }
  const unwrapped = isRecord(raw) && isRecord(raw.data) ? raw.data : raw
  if (!isRecord(unwrapped)) {
    return null
  }
  return (
    toStringOrNull(unwrapped.url) ??
    toStringOrNull(unwrapped.downloadUrl) ??
    toStringOrNull(unwrapped.presignedUrl)
  )
}

export function formatApiErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message
  }
  if (isRecord(error)) {
    const detail =
      toStringOrNull(error.detail) ??
      toStringOrNull(error.title) ??
      toStringOrNull(error.message)
    if (detail) {
      return detail
    }
  }
  return fallback
}
