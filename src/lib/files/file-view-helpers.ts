import i18n from "@/lib/i18n"
import { th } from "date-fns/locale"
import { format, formatDistanceToNow, isValid, parseISO } from "date-fns"
import type { FileOwnerTypeResource } from "@/adapters/file-owner-type-adapter"
import type { VisibilityKey } from "@/api/generated/types/Visibility"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import type { FileCategoryKey } from "@/lib/files/file-categories"

export type FilesSystemView = "all" | "shared" | "trash"
export type FilesViewMode = "list" | "grid"
export type FilesSortKey = "newest" | "oldest" | "name-asc" | "size-desc"
export type FilesCategoryFilter = "all" | FileCategoryKey
export type FilesVisibilityFilter = "all" | VisibilityKey

export interface ResolvedFilesView {
  kind: "resource" | FilesSystemView
  viewId: string
  title: string
  description: string
  ownerType?: string
  resource?: FileOwnerTypeResource
  canUpload: boolean
  canFilterVisibility: boolean
  isReadOnly: boolean
}

export interface FilesFilterOptions {
  search: string
  category: FilesCategoryFilter
  visibility: FilesVisibilityFilter
  sort: FilesSortKey
  ownerType?: string
}

export interface StorageSummary {
  totalBytes: number
  totalCount: number
  countsByCategory: Record<FileCategoryKey, number>
  countsByOwnerType: Record<string, number>
}

export function resolveActiveFilesView(
  viewParam: string | undefined,
  resources: FileOwnerTypeResource[]
): ResolvedFilesView {
  if (viewParam === "all") {
    return {
      kind: "all",
      viewId: "all",
      title: "All My Files",
      description: "Every file you uploaded across all resources",
      canUpload: false,
      canFilterVisibility: true,
      isReadOnly: false,
    }
  }
  if (viewParam === "shared") {
    return {
      kind: "shared",
      viewId: "shared",
      title: "Shared with me",
      description: "Public files available across your workspace tenant",
      canUpload: false,
      canFilterVisibility: false,
      isReadOnly: true,
    }
  }
  if (viewParam === "trash") {
    return {
      kind: "trash",
      viewId: "trash",
      title: "Trash",
      description: "Soft-deleted files awaiting retention cleanup",
      canUpload: false,
      canFilterVisibility: false,
      isReadOnly: true,
    }
  }

  const matched =
    resources.find((res) => res.ownerType.toLowerCase() === (viewParam ?? "").toLowerCase()) ??
    resources[0]

  if (matched) {
    return {
      kind: "resource",
      viewId: matched.ownerType,
      title: matched.label,
      description: matched.description,
      ownerType: matched.ownerType,
      resource: matched,
      canUpload: matched.allowUpload && !matched.isReadOnly,
      canFilterVisibility: !matched.isReadOnly,
      isReadOnly: matched.isReadOnly,
    }
  }

  return {
    kind: "all",
    viewId: "all",
    title: "All My Files",
    description: "Every file you uploaded across all resources",
    canUpload: false,
    canFilterVisibility: true,
    isReadOnly: false,
  }
}

export function canMutateFileAsset(options: {
  file: NormalizedFileAsset
  resources: FileOwnerTypeResource[]
  activeView: ResolvedFilesView
  currentUserId?: string
}): boolean {
  const { file, resources, activeView, currentUserId } = options
  if (activeView.isReadOnly || activeView.kind === "trash" || activeView.kind === "shared") {
    return false
  }
  const ownerResource = resources.find(
    (res) => res.ownerType.toLowerCase() === file.ownerType.toLowerCase()
  )
  if (!ownerResource || ownerResource.isReadOnly) {
    return false
  }
  if (!file.createdByUserId || !currentUserId) {
    return true
  }
  return file.createdByUserId === currentUserId
}

function compareFiles(a: NormalizedFileAsset, b: NormalizedFileAsset, sort: FilesSortKey): number {
  if (sort === "name-asc") {
    return a.originalFileName.localeCompare(b.originalFileName)
  }
  if (sort === "size-desc") {
    return b.sizeBytes - a.sizeBytes
  }
  const timeA = Date.parse(a.createdAtUtc) || 0
  const timeB = Date.parse(b.createdAtUtc) || 0
  return sort === "oldest" ? timeA - timeB : timeB - timeA
}

function matchesFilters(
  file: NormalizedFileAsset,
  options: FilesFilterOptions,
  query: string
): boolean {
  if (options.ownerType && file.ownerType.toLowerCase() !== options.ownerType.toLowerCase()) {
    return false
  }
  if (options.category !== "all" && file.category !== options.category) {
    return false
  }
  if (options.visibility !== "all" && file.visibility !== options.visibility) {
    return false
  }
  if (!query) {
    return true
  }
  return (
    file.originalFileName.toLowerCase().includes(query) ||
    file.contentType.toLowerCase().includes(query) ||
    file.ownerType.toLowerCase().includes(query)
  )
}

export function filterAndSortFiles(
  files: NormalizedFileAsset[],
  options: FilesFilterOptions
): NormalizedFileAsset[] {
  const query = options.search.trim().toLowerCase()
  return files
    .filter((file) => matchesFilters(file, options, query))
    .toSorted((a, b) => compareFiles(a, b, options.sort))
}

export function computeStorageSummary(files: NormalizedFileAsset[]): StorageSummary {
  const countsByCategory: Record<FileCategoryKey, number> = {
    Image: 0,
    Document: 0,
    Archive: 0,
  }
  const countsByOwnerType: Record<string, number> = {}
  let totalBytes = 0

  for (const file of files) {
    totalBytes += file.sizeBytes
    if (file.category) {
      countsByCategory[file.category] += 1
    }
    countsByOwnerType[file.ownerType] = (countsByOwnerType[file.ownerType] ?? 0) + 1
  }

  return {
    totalBytes,
    totalCount: files.length,
    countsByCategory,
    countsByOwnerType,
  }
}

export function formatFileDate(iso: string | null | undefined): string {
  if (!iso) {
    return "—"
  }
  const parsed = parseISO(iso)
  if (!isValid(parsed)) {
    return "—"
  }
  return i18n.resolvedLanguage === "th"
    ? format(parsed, "d MMM yyyy", { locale: th })
    : format(parsed, "MMM d, yyyy")
}

export function formatFileDateTime(iso: string | null | undefined): string {
  if (!iso) {
    return "—"
  }
  const parsed = parseISO(iso)
  if (!isValid(parsed)) {
    return "—"
  }
  return i18n.resolvedLanguage === "th"
    ? format(parsed, "d MMM yyyy HH:mm", { locale: th })
    : format(parsed, "MMM d, yyyy 'at' HH:mm")
}

export function formatRelativeFileDate(iso: string | null | undefined): string {
  if (!iso) {
    return "—"
  }
  const parsed = parseISO(iso)
  if (!isValid(parsed)) {
    return "—"
  }
  return formatDistanceToNow(parsed, {
    addSuffix: true,
    locale: i18n.resolvedLanguage === "th" ? th : undefined,
  })
}
