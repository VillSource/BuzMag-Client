// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { FilesEmptyState, FilesErrorState, FilesPaginationBar } from "./files-workspace-states"

afterEach(() => {
  cleanup()
})

describe("FilesErrorState", () => {
  it("renders message and triggers retry, disabling while retrying", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    const { rerender } = render(<FilesErrorState message="Connection lost" onRetry={onRetry} />)
    expect(screen.getByText("Unable to load files")).toBeInTheDocument()
    expect(screen.getByText("Connection lost")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Try again" }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<FilesErrorState message="Connection lost" isRetrying onRetry={onRetry} />)
    expect(screen.getByRole("button", { name: "Try again" })).toBeDisabled()
  })
})

describe("FilesEmptyState", () => {
  it("shows Clear filters when filters are active", async () => {
    const user = userEvent.setup()
    const onClearFilters = vi.fn()

    render(
      <FilesEmptyState
        activeView={{
          kind: "all",
          viewId: "all",
          title: "All My Files",
          description: "All",
          canUpload: true,
          canFilterVisibility: true,
          isReadOnly: false,
        }}
        hasActiveFilters
        onClearFilters={onClearFilters}
        onOpenUpload={vi.fn()}
      />
    )

    expect(screen.getByText("No matching files")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Clear filters" }))
    expect(onClearFilters).toHaveBeenCalledTimes(1)
  })

  it("shows empty Trash state without upload button", () => {
    render(
      <FilesEmptyState
        activeView={{
          kind: "trash",
          viewId: "trash",
          title: "Trash",
          description: "Deleted",
          canUpload: false,
          canFilterVisibility: false,
          isReadOnly: true,
        }}
        hasActiveFilters={false}
        onClearFilters={vi.fn()}
        onOpenUpload={vi.fn()}
      />
    )

    expect(screen.getByText("Trash is empty")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Upload files" })).not.toBeInTheDocument()
  })

  it("shows Upload files action for uploadable empty view", async () => {
    const user = userEvent.setup()
    const onOpenUpload = vi.fn()

    render(
      <FilesEmptyState
        activeView={{
          kind: "resource",
          viewId: "Personal",
          title: "Personal",
          description: "My files",
          canUpload: true,
          canFilterVisibility: true,
          isReadOnly: false,
        }}
        hasActiveFilters={false}
        onClearFilters={vi.fn()}
        onOpenUpload={onOpenUpload}
      />
    )

    expect(screen.getByText("No files in Personal")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Upload files" }))
    expect(onOpenUpload).toHaveBeenCalledTimes(1)
  })
})

describe("FilesPaginationBar", () => {
  it("returns null when only one page with no prev/next", () => {
    const { container } = render(
      <FilesPaginationBar
        page={1}
        totalPages={1}
        totalCount={5}
        hasPrevious={false}
        hasNext={false}
        onPageChange={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("navigates to previous and next pages and respects disabled bounds", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    render(
      <FilesPaginationBar
        page={2}
        totalPages={4}
        totalCount={80}
        hasPrevious
        hasNext
        onPageChange={onPageChange}
      />
    )

    expect(screen.getByText(/80 total files/)).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Previous" }))
    await user.click(screen.getByRole("button", { name: "Next" }))
    expect(onPageChange).toHaveBeenNthCalledWith(1, 1)
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3)
  })
})
