// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  WorkflowConfirmDeleteDialog,
  WorkflowErrorState,
  WorkflowPageHeader,
  WorkflowPaginationBar,
} from "./workflow-list-primitives"

afterEach(() => {
  cleanup()
})

describe("WorkflowPageHeader", () => {
  it("renders title, description, and optional actions", () => {
    render(
      <WorkflowPageHeader
        title="Workflow Definitions"
        description="Manage your blueprints"
        actions={<button type="button">New Workflow</button>}
      />
    )
    expect(screen.getByRole("heading", { name: "Workflow Definitions" })).toBeInTheDocument()
    expect(screen.getByText("Manage your blueprints")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "New Workflow" })).toBeInTheDocument()
  })
})

describe("WorkflowErrorState", () => {
  it("renders defaults and hides retry button when onRetry is omitted", () => {
    render(<WorkflowErrorState />)
    expect(screen.getByText("Could not load workflow data")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /retry/i })).not.toBeInTheDocument()
  })

  it("calls onRetry when Retry button is clicked", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(<WorkflowErrorState title="Boom" description="Network lost" onRetry={onRetry} />)
    expect(screen.getByText("Boom")).toBeInTheDocument()
    expect(screen.getByText("Network lost")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })
})

describe("WorkflowPaginationBar", () => {
  it("handles zero items with disabled prev/next", () => {
    const onPageChange = vi.fn()
    render(
      <WorkflowPaginationBar page={1} pageSize={10} totalCount={0} onPageChange={onPageChange} />
    )
    expect(screen.getByText("1 / 1")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: /prev/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled()
  })

  it("navigates to previous and next pages within bounds", async () => {
    const user = userEvent.setup()
    const onPageChange = vi.fn()
    render(
      <WorkflowPaginationBar page={2} pageSize={10} totalCount={35} onPageChange={onPageChange} />
    )
    expect(screen.getByText("2 / 4")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /prev/i }))
    await user.click(screen.getByRole("button", { name: /next/i }))
    expect(onPageChange).toHaveBeenNthCalledWith(1, 1)
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3)
  })

  it("disables Next on last page", () => {
    render(<WorkflowPaginationBar page={4} pageSize={10} totalCount={35} onPageChange={vi.fn()} />)
    expect(screen.getByRole("button", { name: /prev/i })).toBeEnabled()
    expect(screen.getByRole("button", { name: /next/i })).toBeDisabled()
  })
})

describe("WorkflowConfirmDeleteDialog", () => {
  it("renders title/description and fires onConfirm when confirmed", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()
    render(
      <WorkflowConfirmDeleteDialog
        open
        onOpenChange={onOpenChange}
        title="Delete item?"
        description="This cannot be undone."
        confirmLabel="Remove"
        onConfirm={onConfirm}
      />
    )
    expect(screen.getByText("Delete item?")).toBeInTheDocument()
    expect(screen.getByText("This cannot be undone.")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Remove" }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it("disables Cancel and confirm buttons while pending", () => {
    render(
      <WorkflowConfirmDeleteDialog
        open
        onOpenChange={vi.fn()}
        title="Delete?"
        description="Wait..."
        isPending
        onConfirm={vi.fn()}
      />
    )
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Delete" })).toBeDisabled()
  })
})
