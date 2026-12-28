// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  OrgEmptyState,
  OrgErrorState,
  OrgPagination,
  OrgSearchInput,
  OrgStatusBadge,
} from "@/components/organization/shared/org-list-primitives"

describe("OrgSearchInput", () => {
  afterEach(cleanup)

  it("types into input and clears value via Clear search button", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const { rerender } = render(
      <OrgSearchInput value="" placeholder="Search units" onChange={onChange} />
    )

    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument()

    await user.type(screen.getByPlaceholderText("Search units"), "a")
    expect(onChange).toHaveBeenCalledWith("a")

    rerender(<OrgSearchInput value="abc" placeholder="Search units" onChange={onChange} />)
    await user.click(screen.getByRole("button", { name: "Clear search" }))
    expect(onChange).toHaveBeenLastCalledWith("")
  })
})

describe("OrgStatusBadge", () => {
  afterEach(cleanup)

  it("renders Active and Inactive labels", () => {
    const { rerender } = render(<OrgStatusBadge active />)
    expect(screen.getByText("Active")).toBeInTheDocument()

    rerender(<OrgStatusBadge active={false} />)
    expect(screen.getByText("Inactive")).toBeInTheDocument()
  })
})

describe("OrgErrorState and OrgEmptyState", () => {
  afterEach(cleanup)

  it("renders error state and triggers Retry callback", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<OrgErrorState title="Failed to load" description="Network error" onRetry={onRetry} />)

    expect(screen.getByText("Failed to load")).toBeInTheDocument()
    expect(screen.getByText("Network error")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders empty state with optional action", () => {
    render(
      <OrgEmptyState
        icon={<span data-testid="empty-icon" />}
        title="No records"
        description="Try creating one."
        action={<button type="button">Create</button>}
      />
    )

    expect(screen.getByTestId("empty-icon")).toBeInTheDocument()
    expect(screen.getByText("No records")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Create" })).toBeInTheDocument()
  })
})

describe("OrgPagination", () => {
  afterEach(cleanup)

  it("returns null when totalCount is 0", () => {
    const { container } = render(
      <OrgPagination
        pageNumber={1}
        totalPages={1}
        totalCount={0}
        itemLabel="units"
        hasPrevious={false}
        hasNext={false}
        onPageChange={vi.fn()}
      />
    )

    expect(container).toBeEmptyDOMElement()
  })

  it("hides navigation buttons when totalPages is 1", () => {
    render(
      <OrgPagination
        pageNumber={1}
        totalPages={1}
        totalCount={5}
        itemLabel="units"
        hasPrevious={false}
        hasNext={false}
        onPageChange={vi.fn()}
      />
    )

    expect(screen.getByText("5 units")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Previous/i })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Next/i })).not.toBeInTheDocument()
  })

  it("navigates between pages and respects disabled bounds", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(
      <OrgPagination
        pageNumber={2}
        totalPages={4}
        totalCount={40}
        itemLabel="units"
        hasPrevious
        hasNext
        onPageChange={onPageChange}
      />
    )

    expect(screen.getByText("Page 2 of 4 · 40 units")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /Previous/i }))
    expect(onPageChange).toHaveBeenLastCalledWith(1)

    await user.click(screen.getByRole("button", { name: /Next/i }))
    expect(onPageChange).toHaveBeenLastCalledWith(3)
  })
})
