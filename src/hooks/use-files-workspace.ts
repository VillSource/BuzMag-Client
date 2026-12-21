import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { useFilesActions } from "@/hooks/use-files-actions"
import {
  useFileOwnerTypesQuery,
  useMyFilesPagedQuery,
  useSharedFilesPagedQuery,
  useTrashedFilesPagedQuery,
} from "@/hooks/use-files-queries"
import {
  useFilesDialogState,
  useFilesFilterState,
  useFilesWorkspaceSyncEffects,
} from "@/hooks/use-files-workspace-state"
import { useAuth } from "@/lib/auth/auth-context"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import {
  canMutateFileAsset,
  computeStorageSummary,
  filterAndSortFiles,
  resolveActiveFilesView,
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

  let activeQuery:
    | typeof myFilesQuery
    | typeof sharedFilesQuery
    | typeof trashedFilesQuery = myFilesQuery
  if (activeView.kind === "shared") {
    activeQuery = sharedFilesQuery
  } else if (activeView.kind === "trash") {
    activeQuery = trashedFilesQuery
  }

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

  useFilesWorkspaceSyncEffects({
    viewId: activeView.viewId,
    page: filters.page,
    totalPages: activeQuery.data?.totalPages,
    setPage: filters.setPage,
    clearFilters: filters.handleClearFilters,
    resetOverlays: dialogs.resetOverlays,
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

  return {
    currentUserId,
    ownerTypesLoading: ownerTypesQuery.isLoading,
    resources,
    uploadableResources,
    activeView,
    activeQuery,
    visibleFiles,
    storageSummary,
    defaultUploadOwnerType: uploadableResources[0]?.ownerType ?? "MyFiles",
    canMutateFile,
    handleSelectView,
    handleBackToResources: () => void navigate({ to: "/files" }),
    handleOpenUpload,
    ...filters,
    ...dialogs,
    ...actions,
  }
}

export type FilesWorkspaceState = ReturnType<typeof useFilesWorkspace>
