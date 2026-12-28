// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { TooltipProvider } from "@/components/ui/tooltip"
import { FilesToolbar, type FilesToolbarProps } from "./files-toolbar"

function makeProps(overrides: Partial<FilesToolbarProps> = {}): FilesToolbarProps {
  return {
    activeView: {
      kind: "resource",
      viewId: "Personal",
      title: "Personal Drive",
      description: "Private uploads",
      ownerType: "Personal",
      canUpload: true,
      canFilterVisibility: true,
      isReadOnly: false,
    },
    visibleCount: 12,
    search: "",
    category: "all",
    visibility: "all",
    sort: "newest",
    viewMode: "list",
    isFetching: false,
    showMobileMenuButton: true,
    onOpenMobileSidebar: vi.fn(),
    onSearchChange: vi.fn(),
    onCategoryChange: vi.fn(),
    onVisibilityChange: vi.fn(),
    onSortChange: vi.fn(),
    onViewModeChange: vi.fn(),
    onRefresh: vi.fn(),
    onOpenUpload: vi.fn(),
    ...overrides,
  }
}

function renderToolbar(props: FilesToolbarProps) {
  return render(
    <TooltipProvider>
      <FilesToolbar {...props} />
    </TooltipProvider>
  )
}

afterEach(() => {
  cleanup()
})

describe("FilesToolbar", () => {
  it("renders view header, mobile menu button, upload, refresh, and view mode toggle", async () => {
    const user = userEvent.setup()
    const props = makeProps()

    renderToolbar(props)

    expect(screen.getByRole("heading", { name: "Personal Drive" })).toBeInTheDocument()
    expect(screen.getByText("Personal")).toBeInTheDocument()
    expect(screen.getByText("12")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Open file resources" }))
    expect(props.onOpenMobileSidebar).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Upload" }))
    expect(props.onOpenUpload).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Refresh files" }))
    expect(props.onRefresh).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Grid view" }))
    expect(props.onViewModeChange).toHaveBeenCalledWith("grid")
  })

  it("hides mobile menu, upload, and visibility filter when disabled by view", () => {
    renderToolbar(
      makeProps({
        showMobileMenuButton: false,
        isFetching: true,
        activeView: {
          kind: "shared",
          viewId: "shared",
          title: "Shared with me",
          description: "Public files",
          canUpload: false,
          canFilterVisibility: false,
          isReadOnly: true,
        },
      })
    )

    expect(screen.queryByRole("button", { name: "Open file resources" })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Upload" })).not.toBeInTheDocument()
    expect(screen.queryByLabelText("Filter by visibility")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Refresh files" })).toBeDisabled()
  })

  it("handles search input and clearing", async () => {
    const user = userEvent.setup()
    const onSearchChange = vi.fn()

    renderToolbar(makeProps({ search: "invoice", onSearchChange }))
    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(onSearchChange).toHaveBeenCalledWith("")
  })
})
