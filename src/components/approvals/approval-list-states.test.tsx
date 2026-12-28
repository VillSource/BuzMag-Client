// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  ApprovalEmptyState,
  ApprovalErrorState,
  ApprovalListSkeleton,
  ApprovalPaginationBar,
} from "@/components/approvals/approval-list-states"

const mockSignIn = vi.fn<() => Promise<void>>()

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ signIn: mockSignIn }),
}))

describe("approval-list-states", () => {
  beforeEach(() => {
    mockSignIn.mockResolvedValue(undefined)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  describe("ApprovalListSkeleton", () => {
    it("renders 6 rows by default and respects custom row count", () => {
      const { container, rerender } = render(<ApprovalListSkeleton />)
      expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(18)

      rerender(<ApprovalListSkeleton rows={2} />)
      expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(6)
    })
  })

  describe("ApprovalEmptyState", () => {
    it("renders title with and without description", () => {
      const { rerender } = render(<ApprovalEmptyState title="No tasks" />)
      expect(screen.getByText("No tasks")).toBeInTheDocument()

      rerender(<ApprovalEmptyState title="No tasks" description="Nothing to show here." />)
      expect(screen.getByText("Nothing to show here.")).toBeInTheDocument()
    })
  })

  describe("ApprovalErrorState", () => {
    it("renders forbidden state with Try again button on 403", async () => {
      const user = userEvent.setup()
      const onRetry = vi.fn()

      render(<ApprovalErrorState error={{ status: 403 }} onRetry={onRetry} />)

      expect(screen.getByText("Missing permission")).toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: "Try again" }))
      expect(onRetry).toHaveBeenCalledTimes(1)
    })

    it("renders unauthorized state with Sign in again button on 401", async () => {
      const user = userEvent.setup()

      render(<ApprovalErrorState error={{ status: 401 }} onRetry={vi.fn()} />)

      expect(screen.getByText("Sign in required")).toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: "Sign in again" }))
      expect(mockSignIn).toHaveBeenCalledTimes(1)
    })

    it("renders generic error title and server message for unknown errors", async () => {
      const user = userEvent.setup()
      const onRetry = vi.fn()

      render(<ApprovalErrorState error={new Error("Service unavailable")} onRetry={onRetry} />)

      expect(screen.getByText("Could not load tasks")).toBeInTheDocument()
      expect(screen.getByText("Service unavailable")).toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: "Try again" }))
      expect(onRetry).toHaveBeenCalledTimes(1)
    })
  })

  describe("ApprovalPaginationBar", () => {
    it("returns null when totalCount is 0", () => {
      const { container } = render(
        <ApprovalPaginationBar
          pageNumber={1}
          pageSize={20}
          totalCount={0}
          totalPages={0}
          hasPrevious={false}
          hasNext={false}
          onPageChange={vi.fn()}
          onPageSizeChange={vi.fn()}
        />
      )
      expect(container).toBeEmptyDOMElement()
    })

    it("clamps totalPages to at least 1 and handles prev/next navigation", async () => {
      const user = userEvent.setup()
      const onPageChange = vi.fn()

      render(
        <ApprovalPaginationBar
          pageNumber={2}
          pageSize={20}
          totalCount={45}
          totalPages={0}
          hasPrevious
          hasNext
          onPageChange={onPageChange}
          onPageSizeChange={vi.fn()}
        />
      )

      expect(screen.getByText(/45/)).toBeInTheDocument()
      await user.click(screen.getByRole("button", { name: "Prev" }))
      await user.click(screen.getByRole("button", { name: "Next" }))

      expect(onPageChange).toHaveBeenNthCalledWith(1, 1)
      expect(onPageChange).toHaveBeenNthCalledWith(2, 3)
    })

    it("disables Prev and Next buttons while loading or at bounds", () => {
      const { rerender } = render(
        <ApprovalPaginationBar
          pageNumber={1}
          pageSize={20}
          totalCount={10}
          totalPages={1}
          hasPrevious={false}
          hasNext={false}
          onPageChange={vi.fn()}
          onPageSizeChange={vi.fn()}
        />
      )

      expect(screen.getByRole("button", { name: "Prev" })).toBeDisabled()
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()

      rerender(
        <ApprovalPaginationBar
          pageNumber={2}
          pageSize={20}
          totalCount={60}
          totalPages={3}
          hasPrevious
          hasNext
          isLoading
          onPageChange={vi.fn()}
          onPageSizeChange={vi.fn()}
        />
      )

      expect(screen.getByRole("button", { name: "Prev" })).toBeDisabled()
      expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
    })

    it("invokes onPageSizeChange when a new page size is selected", async () => {
      const user = userEvent.setup()
      const onPageSizeChange = vi.fn()

      render(
        <ApprovalPaginationBar
          pageNumber={1}
          pageSize={20}
          totalCount={100}
          totalPages={5}
          hasPrevious={false}
          hasNext
          onPageChange={vi.fn()}
          onPageSizeChange={onPageSizeChange}
        />
      )

      await user.click(screen.getByLabelText("Rows per page"))
      await user.click(screen.getByRole("option", { name: "50 / page" }))

      expect(onPageSizeChange).toHaveBeenCalledWith(50)
    })
  })
})
