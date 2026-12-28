// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  AdminEmptyState,
  AdminErrorState,
  AdminListSkeleton,
  AdminPanelError,
} from "./admin-list-states"

afterEach(() => {
  cleanup()
})

describe("admin-list-states", () => {
  it("renders accessible loading skeleton status region", () => {
    render(<AdminListSkeleton rows={3} />)

    const status = screen.getByRole("status", { name: "Loading list" })
    expect(status).toBeInTheDocument()
    expect(status).toHaveAttribute("aria-live", "polite")
  })

  it("renders AdminPanelError message and triggers retry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(<AdminPanelError message="Failed to load members" onRetry={onRetry} />)

    expect(screen.getByText("Failed to load members")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders AdminErrorState title, description, and triggers retry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <AdminErrorState
        title="Unable to load users"
        description="Please try again."
        onRetry={onRetry}
      />
    )

    expect(screen.getByText("Unable to load users")).toBeInTheDocument()
    expect(screen.getByText("Please try again.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders AdminEmptyState with and without optional action", () => {
    const { rerender } = render(
      <AdminEmptyState
        icon={<span data-testid="empty-icon">icon</span>}
        title="No records"
        description="Nothing here yet."
      />
    )

    expect(screen.getByTestId("empty-icon")).toBeInTheDocument()
    expect(screen.getByText("No records")).toBeInTheDocument()
    expect(screen.getByText("Nothing here yet.")).toBeInTheDocument()
    expect(screen.queryByRole("button")).not.toBeInTheDocument()

    rerender(
      <AdminEmptyState
        icon={<span data-testid="empty-icon">icon</span>}
        title="No records"
        description="Nothing here yet."
        action={<button type="button">Create item</button>}
      />
    )

    expect(screen.getByRole("button", { name: "Create item" })).toBeInTheDocument()
  })
})
