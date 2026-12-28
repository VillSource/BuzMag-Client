// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { FilesMobileHeader, type FilesMobileHeaderProps } from "./files-mobile-header"

function makeProps(overrides: Partial<FilesMobileHeaderProps> = {}): FilesMobileHeaderProps {
  return {
    activeView: {
      kind: "all",
      viewId: "all",
      title: "All My Files",
      description: "Every file",
      canUpload: true,
      canFilterVisibility: true,
      isReadOnly: false,
    },
    visibleCount: 4,
    search: "",
    category: "all",
    visibility: "all",
    sort: "newest",
    viewMode: "list",
    isFetching: false,
    onBack: vi.fn(),
    onSearchChange: vi.fn(),
    onCategoryChange: vi.fn(),
    onVisibilityChange: vi.fn(),
    onSortChange: vi.fn(),
    onViewModeChange: vi.fn(),
    onRefresh: vi.fn(),
    ...overrides,
  }
}

afterEach(() => {
  cleanup()
})

describe("FilesMobileHeader", () => {
  it("renders title, count, back button, refresh, and view mode toggles", async () => {
    const user = userEvent.setup()
    const props = makeProps()

    render(<FilesMobileHeader {...props} />)

    expect(screen.getByRole("heading", { name: "All My Files" })).toBeInTheDocument()
    expect(screen.getByText("4")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Back to resources" }))
    expect(props.onBack).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Refresh files" }))
    expect(props.onRefresh).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Grid view" }))
    expect(props.onViewModeChange).toHaveBeenCalledWith("grid")
  })

  it("handles search input and clear search button", async () => {
    const user = userEvent.setup()
    const onSearchChange = vi.fn()

    const { rerender } = render(
      <FilesMobileHeader {...makeProps({ search: "", onSearchChange })} />
    )
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument()

    await user.type(screen.getByLabelText("Search files"), "a")
    expect(onSearchChange).toHaveBeenCalledWith("a")

    rerender(<FilesMobileHeader {...makeProps({ search: "report", onSearchChange })} />)
    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(onSearchChange).toHaveBeenCalledWith("")
  })

  it("hides visibility filter when view cannot filter visibility and disables refresh while fetching", () => {
    render(
      <FilesMobileHeader
        {...makeProps({
          isFetching: true,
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

    expect(screen.getByRole("button", { name: "Refresh files" })).toBeDisabled()
    expect(screen.queryByLabelText("Filter by visibility")).not.toBeInTheDocument()
    expect(screen.getByLabelText("Filter by category")).toBeInTheDocument()
    expect(screen.getByLabelText("Sort files")).toBeInTheDocument()
  })
})
