import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { useFilesActions } from "@/hooks/use-files-actions"
import {
  useFileOwnerTypesQuery,
  useMyFilesPagedQuery,
  useSharedFilesPagedQuery,
  useTrashedFilesPagedQuery,
} from "@/hooks/use-files-queries"
import { useAuth } from "@/lib/auth/auth-context"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import {
  canMutateFileAsset,
  computeStorageSummary,
  filterAndSortFiles,
  resolveActiveFilesView,
  type FilesCategoryFilter,
  type FilesSortKey,
  type FilesViewMode,
  type FilesVisibilityFilter,
  type ResolvedFilesView,
} from "@/lib/files/file-view-helpers"

const MY_FILES_PAGE_SIZE = 50
const SECONDARY_VIEW_PAGE_SIZE = 24

function useActiveFilesData(activeView: ResolvedFilesView, page: number) {
  const isMyFilesView =
    activeView.kind === "resource" || activeView.kind === "all"

  const myFilesQuery = useMyFilesPagedQuery({
    page: isMyFilesView ? page : 1,
    pageSize: MY_FILES_PAGE_SIZE,
    enabled: true,
  })
  const sharedFilesQuery = useSharedFilesPagedQuery({
    page,
    pageSize: SECONDARY_VIEW_PAGE_SIZE,
    enabled: activeView.kind === "shared",
  })
  const trashedFilesQuery = useTrashedFilesPagedQuery({
    page,
    pageSize: SECONDARY_VIEW_PAGE_SIZE,
    enabled: activeView.kind === "trash",
  })

  const activeQuery =
    activeView.kind === "shared"
      ? sharedFilesQuery
      : activeView.kind === "trash"
        ? trashedFilesQuery
        : myFilesQuery

  const myFilesItems = React.useMemo(
    () => myFilesQuery.data?.items ?? [],
    [myFilesQuery.data]
  )
  const storageSummary = React.useMemo(
    () => computeStorageSummary(myFilesItems),
    [myFilesItems]
  )

  return { activeQuery, storageSummary }
}

function useFilesFilterState(viewId: string, canFilterVisibility: boolean) {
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

  const handleClearFilters = React.useCallback(() => {
    setSearch("")
    setCategory("all")
    setVisibility("all")
  }, [])

  const effectiveVisibility = canFilterVisibility ? visibility : "all"
  const hasActiveFilters =
    search.trim().length > 0 ||
    category !== "all" ||
    effectiveVisibility !== "all"

  return {
    page,
    setPage,
    search,
    setSearch,
    category,
    setCategory,
    visibility: effectiveVisibility,
    setVisibility,
    sort,
    setSort,
    viewMode,
    setViewMode,
    hasActiveFilters,
    handleClearFilters,
  }
}

function useFilesDialogState() {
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
  }
}

export function useFilesWorkspace(viewParam?: string) {
  const navigate = useNavigate()
  const { user, userProfile } = useAuth()
  const currentUserId = user?.profile.sub ?? userProfile?.id ?? null

  const ownerTypesQuery = useFileOwnerTypesQuery()
  const resources = React.useMemo(
    () => ownerTypesQuery.data ?? [],
    [ownerTypesQuery.data]
  )
  const uploadableResources = React.useMemo(
    () => resources.filter((res) => res.allowUpload && !res.isReadOnly),
    [resources]
  )
  const activeView = React.useMemo(
    () => resolveActiveFilesView(viewParam, resources),
    [viewParam, resources]
  )

  const filters = useFilesFilterState(
    activeView.viewId,
    activeView.canFilterVisibility
  )
  const { activeQuery, storageSummary } = useActiveFilesData(
    activeView,
    filters.page
  )
  const dialogs = useFilesDialogState()
  const actions = useFilesActions({
    onFileRemoved: dialogs.handleFileRemoved,
    onFileUpdated: dialogs.handleFileUpdated,
  })

  const rawItems = React.useMemo(
    () => activeQuery.data?.items ?? [],
    [activeQuery.data]
  )
  const visibleFiles = React.useMemo(
    () =>
      filterAndSortFiles(rawItems, {
        search: filters.search,
        category: filters.category,
        visibility: filters.visibility,
        sort: filters.sort,
        ownerType: activeView.ownerType,
      }),
    [rawItems, filters.search, filters.category, filters.visibility, filters.sort, activeView]
  )

  const canMutateFile = React.useCallback(
    (file: NormalizedFileAsset) =>
      canMutateFileAsset({
        file,
        resources,
        activeView,
        currentUserId: currentUserId ?? undefined,
      }),
    [resources, activeView, currentUserId]
  )

  const handleSelectView = React.useCallback(
    (nextViewId: string) => {
      dialogs.setSelectedFileId(undefined)
      void navigate({ to: "/files/$view", params: { view: nextViewId } })
    },
    [dialogs, navigate]
  )

  const handleBackToResources = React.useCallback(() => {
    void navigate({ to: "/files" })
  }, [navigate])

  const handleOpenUpload = React.useCallback(
    (filesToQueue?: File[]) => {
      if (!activeView.canUpload) {
        return
      }
      dialogs.setDroppedFiles(filesToQueue ?? [])
      dialogs.setUploadDialogOpen(true)
    },
    [activeView.canUpload, dialogs]
  )

  const defaultUploadOwnerType =
    uploadableResources[0]?.ownerType ?? "MyFiles"

  return {
    currentUserId,
    ownerTypesLoading: ownerTypesQuery.isLoading,
    resources,
    uploadableResources,
    activeView,
    activeQuery,
    visibleFiles,
    storageSummary,
    defaultUploadOwnerType,
    canMutateFile,
    handleSelectView,
    handleBackToResources,
    handleOpenUpload,
    ...filters,
    ...dialogs,
    ...actions,
  }
}

export type FilesWorkspaceState = ReturnType<typeof useFilesWorkspace>
