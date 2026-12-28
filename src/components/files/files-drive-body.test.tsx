// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { FilesDrivePaneProps } from "@/components/files/files-drive-pane"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"
import { DriveBodyContent } from "./files-drive-body"

vi.mock("@/components/files/files-list-view", () => ({
  FilesListView: () => <div data-testid="list-view" />,
}))
vi.mock("@/components/files/files-grid-view", () => ({
  FilesGridView: () => <div data-testid="grid-view" />,
}))
vi.mock("@/components/files/files-mobile-card-list", () => ({
  FilesMobileCardList: () => <div data-testid="mobile-list-view" />,
}))

function makeFile(): NormalizedFileAsset {
  return {
    id: "file-1",
    ownerType: "Personal",
    ownerId: "u1",
    originalFileName: "a.pdf",
    contentType: "application/pdf",
    sizeBytes: 100,
    visibility: "Private",
    status: "Available",
    scanStatus: 1,
    createdAtUtc: "2026-01-15T10:00:00Z",
    publicUrl: null,
    createdByUserId: "u1",
    deletedOnUtc: null,
    deletedBy: null,
    category: "Document",
  }
}

function makeProps(overrides: Partial<FilesDrivePaneProps> = {}): FilesDrivePaneProps {
  return {
    isMobile: false,
    activeView: {
      kind: "all",
      viewId: "all",
      title: "All My Files",
      description: "All files",
      canUpload: true,
      canFilterVisibility: true,
      isReadOnly: false,
    },
    files: [makeFile()],
    isLoading: false,
    isFetching: false,
    error: null,
    search: "",
    category: "all",
    visibility: "all",
    sort: "newest",
    viewMode: "list",
    hasActiveFilters: false,
    canMutateFile: () => true,
    onSearchChange: vi.fn(),
    onCategoryChange: vi.fn(),
    onVisibilityChange: vi.fn(),
    onSortChange: vi.fn(),
    onViewModeChange: vi.fn(),
    onClearFilters: vi.fn(),
    onRefresh: vi.fn(),
    onPageChange: vi.fn(),
    onOpenUpload: vi.fn(),
    onSelectFile: vi.fn(),
    onPreview: vi.fn(),
    onDownload: vi.fn(),
    onInspect: vi.fn(),
    onCopyPublicUrl: vi.fn(),
    onToggleVisibility: vi.fn(),
    onRequestDelete: vi.fn(),
    onRestore: vi.fn(),
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("DriveBodyContent", () => {
  it("renders skeleton when loading", () => {
    const { container } = render(<DriveBodyContent props={makeProps({ isLoading: true })} />)
    expect(container.querySelector("[data-slot='skeleton']")).toBeInTheDocument()
  })

  it("renders error state when error is present", () => {
    render(<DriveBodyContent props={makeProps({ error: new Error("Server exploded") })} />)
    expect(screen.getByText("Server exploded")).toBeInTheDocument()
  })

  it("renders empty state when files array is empty", () => {
    render(<DriveBodyContent props={makeProps({ files: [] })} />)
    expect(screen.getByText("No files in All My Files")).toBeInTheDocument()
  })

  it("selects list, grid, and mobile card views appropriately", () => {
    const { rerender } = render(
      <DriveBodyContent props={makeProps({ viewMode: "list", isMobile: false })} />
    )
    expect(screen.getByTestId("list-view")).toBeInTheDocument()

    rerender(<DriveBodyContent props={makeProps({ viewMode: "grid", isMobile: false })} />)
    expect(screen.getByTestId("grid-view")).toBeInTheDocument()

    rerender(<DriveBodyContent props={makeProps({ viewMode: "list", isMobile: true })} />)
    expect(screen.getByTestId("mobile-list-view")).toBeInTheDocument()
  })

  it("dims content when isPlaceholderData is true", () => {
    const { container } = render(
      <DriveBodyContent props={makeProps({ isPlaceholderData: true })} />
    )
    expect(container.firstElementChild).toHaveClass("opacity-60")
  })
})
