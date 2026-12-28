// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { FilesDrivePane, type FilesDrivePaneProps } from "./files-drive-pane"

const mockToastAdd = vi.hoisted(() => vi.fn())

vi.mock("@/components/ui/toast", () => ({
  toast: { add: mockToastAdd },
}))

vi.mock("@/components/files/files-drive-body", () => ({
  DriveBodyContent: () => <div data-testid="drive-body" />,
}))

vi.mock("@/components/files/files-toolbar", () => ({
  FilesToolbar: () => <div data-testid="desktop-toolbar" />,
}))

vi.mock("@/components/files/files-mobile-header", () => ({
  FilesMobileHeader: ({ onBack }: { onBack: () => void }) => (
    <button type="button" onClick={onBack}>
      Mobile Header Back
    </button>
  ),
}))

function makeProps(overrides: Partial<FilesDrivePaneProps> = {}): FilesDrivePaneProps {
  return {
    isMobile: false,
    activeView: {
      kind: "resource",
      viewId: "Personal",
      title: "Personal",
      description: "Personal files",
      ownerType: "Personal",
      canUpload: true,
      canFilterVisibility: true,
      isReadOnly: false,
    },
    files: [],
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

beforeEach(() => {
  mockToastAdd.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("FilesDrivePane", () => {
  it("renders mobile pane with upload FAB when canUpload is true", async () => {
    const user = userEvent.setup()
    const onOpenUpload = vi.fn()
    const onBack = vi.fn()

    render(<FilesDrivePane {...makeProps({ isMobile: true, onOpenUpload, onBack })} />)

    expect(screen.getByTestId("drive-body")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Upload files" }))
    expect(onOpenUpload).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Mobile Header Back" }))
    expect(onBack).toHaveBeenCalledTimes(1)
  })

  it("hides mobile upload FAB when canUpload is false", () => {
    render(
      <FilesDrivePane
        {...makeProps({
          isMobile: true,
          activeView: {
            kind: "trash",
            viewId: "trash",
            title: "Trash",
            description: "Deleted",
            canUpload: false,
            canFilterVisibility: false,
            isReadOnly: true,
          },
        })}
      />
    )

    expect(screen.queryByRole("button", { name: "Upload files" })).not.toBeInTheDocument()
  })

  it("handles desktop drag-and-drop upload when allowed", () => {
    const onOpenUpload = vi.fn()
    const dropped = new File(["abc"], "note.pdf", { type: "application/pdf" })

    const { container } = render(
      <FilesDrivePane {...makeProps({ isMobile: false, onOpenUpload })} />
    )

    const dropRoot = container.firstElementChild as HTMLElement
    fireEvent.dragOver(dropRoot, { dataTransfer: { types: ["Files"] } })
    expect(screen.getByText("Drop files to upload to Personal")).toBeInTheDocument()

    fireEvent.drop(dropRoot, { dataTransfer: { files: [dropped] } })
    expect(onOpenUpload).toHaveBeenCalledWith([dropped])
  })

  it("shows info toast instead of uploading when dropped on read-only view", () => {
    const onOpenUpload = vi.fn()
    const { container } = render(
      <FilesDrivePane
        {...makeProps({
          isMobile: false,
          onOpenUpload,
          activeView: {
            kind: "shared",
            viewId: "shared",
            title: "Shared with me",
            description: "Shared",
            canUpload: false,
            canFilterVisibility: false,
            isReadOnly: true,
          },
        })}
      />
    )

    const dropRoot = container.firstElementChild as HTMLElement
    fireEvent.drop(dropRoot, {
      dataTransfer: { files: [new File(["x"], "x.png", { type: "image/png" })] },
    })

    expect(onOpenUpload).not.toHaveBeenCalled()
    expect(mockToastAdd).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "info",
        title: "Uploads not allowed in this view",
      })
    )
  })
})
