// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { AdminPagination } from "./admin-pagination"

afterEach(() => {
  cleanup()
})

describe("AdminPagination", () => {
  it("returns null when totalCount is 0", () => {
    const { container } = render(
      <AdminPagination
        pageNumber={1}
        totalPages={0}
        totalCount={0}
        itemLabel="users"
        hasPrevious={false}
        hasNext={false}
        onPageChange={vi.fn()}
      />
    )

    expect(container).toBeEmptyDOMElement()
  })

  it("shows only total count without navigation buttons when totalPages is 1", () => {
    render(
      <AdminPagination
        pageNumber={1}
        totalPages={1}
        totalCount={7}
        itemLabel="roles"
        hasPrevious={false}
        hasNext={false}
        onPageChange={vi.fn()}
      />
    )

    expect(screen.getByText("7 roles")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Previous/i })).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /Next/i })).not.toBeInTheDocument()
  })

  it("navigates to previous and next pages and respects disabled flags", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    const { rerender } = render(
      <AdminPagination
        pageNumber={2}
        totalPages={5}
        totalCount={100}
        itemLabel="users"
        hasPrevious
        hasNext
        onPageChange={onPageChange}
      />
    )

    expect(screen.getByText("Page 2 of 5 · 100 users")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Previous/i }))
    expect(onPageChange).toHaveBeenCalledWith(1)

    await user.click(screen.getByRole("button", { name: /Next/i }))
    expect(onPageChange).toHaveBeenCalledWith(3)

    rerender(
      <AdminPagination
        pageNumber={1}
        totalPages={5}
        totalCount={100}
        itemLabel="users"
        hasPrevious={false}
        hasNext
        onPageChange={onPageChange}
      />
    )

    expect(screen.getByRole("button", { name: /Previous/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /Next/i })).toBeEnabled()
  })

  it("clamps previous navigation at page 1 if hasPrevious is unexpectedly true", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()

    render(
      <AdminPagination
        pageNumber={1}
        totalPages={3}
        totalCount={30}
        itemLabel="groups"
        hasPrevious
        hasNext
        onPageChange={onPageChange}
      />
    )

    await user.click(screen.getByRole("button", { name: /Previous/i }))
    expect(onPageChange).toHaveBeenCalledWith(1)
  })
})
