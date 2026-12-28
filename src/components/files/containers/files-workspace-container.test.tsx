// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { FilesWorkspaceState } from "@/hooks/use-files-workspace"
import { FilesWorkspaceContainer } from "./files-workspace-container"

const mockIsMobile = vi.hoisted(() => ({ value: false }))
const mockImmersiveShell = vi.hoisted(() => vi.fn())
const mockWorkspaceState = vi.hoisted(() => ({
  value: {} as FilesWorkspaceState,
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockIsMobile.value,
}))

vi.mock("@/components/shell/shell-chrome-context", () => ({
  useImmersiveMobileShell: mockImmersiveShell,
}))

vi.mock("@/hooks/use-files-workspace", () => ({
  useFilesWorkspace: () => mockWorkspaceState.value,
}))

vi.mock("@/components/files/files-resource-sidebar", () => ({
  FilesResourceSidebar: ({ activeViewId }: { activeViewId?: string }) => (
    <div data-testid="resource-sidebar">{activeViewId ?? "none"}</div>
  ),
}))

vi.mock("@/components/files/files-drive-pane", () => ({
  FilesDrivePane: ({ isMobile }: { isMobile: boolean }) => (
    <div data-testid="drive-pane">{isMobile ? "mobile" : "desktop"}</div>
  ),
}))

vi.mock("@/components/files/file-upload-dialog", () => ({
  FileUploadDialog: () => null,
}))
vi.mock("@/components/files/file-preview-dialog", () => ({
  FilePreviewDialog: () => null,
}))
vi.mock("@/components/files/file-details-sheet", () => ({
  FileDetailsSheet: () => null,
}))
vi.mock("@/components/files/file-delete-dialog", () => ({
  FileDeleteDialog: () => null,
}))

function createBaseState(overrides: Partial<FilesWorkspaceState> = {}): FilesWorkspaceState {
  return {
    ownerTypesLoading: false,
    resources: [],
    uploadableResources: [],
    defaultUploadOwnerType: "Personal",
    currentUserId: "user-1",
    storageSummary: {
      totalBytes: 0,
      totalCount: 0,
      countsByCategory: { Image: 0, Document: 0, Archive: 0 },
      countsByOwnerType: {},
    },
    activeView: {
      kind: "all",
      viewId: "all",
      title: "All My Files",
      description: "All files",
      canUpload: true,
      canFilterVisibility: true,
      isReadOnly: false,
    },
    activeQuery: {
      data: undefined,
      isLoading: false,
      isFetching: false,
      isPlaceholderData: false,
      error: null,
      refetch: vi.fn(),
    } as unknown as FilesWorkspaceState["activeQuery"],
    visibleFiles: [],
    search: "",
    category: "all",
    visibility: "all",
    sort: "newest",
    viewMode: "list",
    hasActiveFilters: false,
    selectedFileId: undefined,
    uploadDialogOpen: false,
    droppedFiles: undefined,
    previewFile: null,
    inspectedFile: null,
    deleteTarget: null,
    isDeleting: false,
    downloadingFileId: null,
    restoringFileId: null,
    updatingVisibilityFileId: null,
    canMutateFile: () => true,
    setSearch: vi.fn(),
    setCategory: vi.fn(),
    setVisibility: vi.fn(),
    setSort: vi.fn(),
    setViewMode: vi.fn(),
    setPage: vi.fn(),
    setSelectedFileId: vi.fn(),
    setUploadDialogOpen: vi.fn(),
    setPreviewFile: vi.fn(),
    setInspectedFile: vi.fn(),
    setDeleteTarget: vi.fn(),
    handleClearFilters: vi.fn(),
    handleOpenUpload: vi.fn(),
    handleSelectView: vi.fn(),
    handleBackToResources: vi.fn(),
    handleDownload: vi.fn(),
    handleCopyPublicUrl: vi.fn(),
    handleToggleVisibility: vi.fn(),
    handleConfirmDelete: vi.fn(),
    handleRestore: vi.fn(),
    ...overrides,
  } as FilesWorkspaceState
}

class MockResizeObserver {
  observe() {
    // noop
  }
  unobserve() {
    // noop
  }
  disconnect() {
    // noop
  }
}

beforeEach(() => {
  mockIsMobile.value = false
  mockImmersiveShell.mockReset()
  mockWorkspaceState.value = createBaseState()
  vi.stubGlobal("ResizeObserver", MockResizeObserver)
})

afterEach(() => {
  cleanup()
})

describe("FilesWorkspaceContainer", () => {
  it("renders workspace skeleton while owner types are loading", () => {
    mockWorkspaceState.value = createBaseState({ ownerTypesLoading: true })
    render(<FilesWorkspaceContainer view="all" />)
    expect(screen.getByRole("status", { name: "Loading files" })).toBeInTheDocument()
  })

  it("renders split sidebar and drive pane on desktop", () => {
    mockIsMobile.value = false
    render(<FilesWorkspaceContainer view="all" />)

    expect(screen.getByTestId("resource-sidebar")).toHaveTextContent("all")
    expect(screen.getByTestId("drive-pane")).toHaveTextContent("desktop")
    expect(mockImmersiveShell).toHaveBeenCalledWith(false)
  })

  it("renders resource sidebar on mobile when no view is selected", () => {
    mockIsMobile.value = true
    render(<FilesWorkspaceContainer view={undefined} />)

    expect(screen.getByTestId("resource-sidebar")).toHaveTextContent("none")
    expect(screen.queryByTestId("drive-pane")).not.toBeInTheDocument()
    expect(mockImmersiveShell).toHaveBeenCalledWith(false)
  })

  it("renders drive pane with immersive mobile shell when mobile view is selected", () => {
    mockIsMobile.value = true
    render(<FilesWorkspaceContainer view="all" />)

    expect(screen.getByTestId("drive-pane")).toHaveTextContent("mobile")
    expect(screen.queryByTestId("resource-sidebar")).not.toBeInTheDocument()
    expect(mockImmersiveShell).toHaveBeenCalledWith(true)
  })
})
