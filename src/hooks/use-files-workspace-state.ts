import * as React from "react"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import type {
  FilesCategoryFilter,
  FilesSortKey,
  FilesViewMode,
  FilesVisibilityFilter,
} from "@/lib/files/file-view-helpers"

export function useFilesFilterState(viewId: string, canFilterVisibility: boolean) {
  const [pageByView, setPageByView] = React.useState<Record<string, number>>({})
  const [search, setSearch] = React.useState("")
  const [category, setCategory] = React.useState<FilesCategoryFilter>("all")
  const [visibility, setVisibility] =
    React.useState<FilesVisibilityFilter>("all")
  const [sort, setSort] = React.useState<FilesSortKey>("newest")
  const [viewMode, setViewMode] = React.useState<FilesViewMode>("list")

  const page = pageByView[viewId] ?? 1
  const setPage = React.useCallback(
    (nextPage: number) => {
      setPageByView((prev) => ({ ...prev, [viewId]: nextPage }))
    },
    [viewId]
  )

  const handleSearchChange = React.useCallback(
    (next: string) => {
      setSearch(next)
      setPage(1)
    },
    [setPage]
  )
  const handleCategoryChange = React.useCallback(
    (next: FilesCategoryFilter) => {
      setCategory(next)
      setPage(1)
    },
    [setPage]
  )
  const handleVisibilityChange = React.useCallback(
    (next: FilesVisibilityFilter) => {
      setVisibility(next)
      setPage(1)
    },
    [setPage]
  )
  const handleClearFilters = React.useCallback(() => {
    setSearch("")
    setCategory("all")
    setVisibility("all")
    setPage(1)
  }, [setPage])

  const effectiveVisibility = canFilterVisibility ? visibility : "all"
  const hasActiveFilters =
    search.trim().length > 0 ||
    category !== "all" ||
    effectiveVisibility !== "all"

  return {
    page,
    setPage,
    search,
    setSearch: handleSearchChange,
    category,
    setCategory: handleCategoryChange,
    visibility: effectiveVisibility,
    setVisibility: handleVisibilityChange,
    sort,
    setSort,
    viewMode,
    setViewMode,
    hasActiveFilters,
    handleClearFilters,
  }
}

export function useFilesDialogState() {
  const [selectedFileId, setSelectedFileId] = React.useState<string>()
  const [inspectedFile, setInspectedFile] =
    React.useState<NormalizedFileAsset | null>(null)
  const [previewFile, setPreviewFile] =
    React.useState<NormalizedFileAsset | null>(null)
  const [deleteTarget, setDeleteTarget] =
    React.useState<NormalizedFileAsset | null>(null)
  const [uploadDialogOpen, setUploadDialogOpen] = React.useState(false)
  const [droppedFiles, setDroppedFiles] = React.useState<File[]>([])

  const handleFileRemoved = React.useCallback((fileId: string) => {
    setDeleteTarget((prev) => (prev?.id === fileId ? null : prev))
    setInspectedFile((prev) => (prev?.id === fileId ? null : prev))
    setPreviewFile((prev) => (prev?.id === fileId ? null : prev))
  }, [])

  const handleFileUpdated = React.useCallback(
    (updated: NormalizedFileAsset) => {
      setInspectedFile((prev) => (prev?.id === updated.id ? updated : prev))
      setPreviewFile((prev) => (prev?.id === updated.id ? updated : prev))
    },
    []
  )

  const resetOverlays = React.useCallback(() => {
    setSelectedFileId(undefined)
    setInspectedFile(null)
    setPreviewFile(null)
    setDeleteTarget(null)
  }, [])

  return {
    selectedFileId,
    setSelectedFileId,
    inspectedFile,
    setInspectedFile,
    previewFile,
    setPreviewFile,
    deleteTarget,
    setDeleteTarget,
    uploadDialogOpen,
    setUploadDialogOpen,
    droppedFiles,
    setDroppedFiles,
    handleFileRemoved,
    handleFileUpdated,
    resetOverlays,
  }
}

export function useFilesWorkspaceSyncEffects(options: {
  viewId: string
  page: number
  totalPages?: number
  setPage: (next: number) => void
  clearFilters: () => void
  resetOverlays: () => void
}) {
  const { viewId, page, totalPages, setPage, clearFilters, resetOverlays } =
    options

  React.useEffect(() => {
    if (totalPages === undefined) {
      return
    }
    const maxPage = Math.max(1, totalPages)
    if (page > maxPage) {
      setPage(maxPage)
    }
  }, [page, setPage, totalPages])

  const prevViewIdRef = React.useRef(viewId)
  React.useEffect(() => {
    if (prevViewIdRef.current === viewId) {
      return
    }
    prevViewIdRef.current = viewId
    clearFilters()
    resetOverlays()
  }, [clearFilters, resetOverlays, viewId])
}
