// @vitest-environment jsdom
import { ApprovalLists, useApprovalLists } from "@/hooks/use-approval-filters"
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import "@/lib/i18n"
afterEach(cleanup)
import userEvent from "@testing-library/user-event"
import { waitFor } from "@testing-library/react"
import { ApprovalWorkspace } from "./approval-workspace"
const navigate = vi.fn()
const filters = vi.fn()
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }))
vi.mock("@/hooks/use-approval-queries", () => ({
  useApprovalCounts: () => ({ data: { totalPending: 4, overdueCount: 1 } }),
  useApprovals: (args: { view: string }) => {
    filters(args)
    return {
      data: {
        items: [
          {
            ...(args.view === "inbox"
              ? { reviewRefId: "r" }
              : {
                  pendingReviewerNames: [],
                  initiatorName: "Lee",
                  anchorName: "Sam",
                  isOnBehalf: true,
                }),
            ...(args.view === "history"
              ? {
                  reviewRefId: "past",
                  reviewStatus: "Reviewed",
                  stageName: "Finance",
                  decision: "Accept",
                  reviewedAtUtc: "2026-01-05T10:00:00Z",
                }
              : {}),
            documentRefId: "d",
            title: "Trip",
            status: "InReview",
            isOverdue: true,
          },
        ],
        totalCount: 4,
      },
    }
  },
}))
it("filters overdue reviews and opens the exact document and review", async () => {
  const user = userEvent.setup()
  render(<ApprovalWorkspace view="inbox" />)
  await user.click(screen.getByRole("button", { name: "Overdue 1" }))
  await waitFor(() =>
    expect(filters).toHaveBeenLastCalledWith(expect.objectContaining({ overdue: true, page: 1 }))
  )
  await user.click(screen.getByRole("button", { name: /Trip/ }))
  expect(navigate).toHaveBeenCalledWith({
    to: "/approvals/tasks/$taskId",
    params: { taskId: "d" },
    search: { from: "awaiting", assignmentId: "r" },
  })
})
it("supports documents submitted for me with a status filter", async () => {
  const user = userEvent.setup()
  render(<ApprovalWorkspace view="forMe" />)
  expect(screen.getByRole("heading", { name: "Delegated" })).toBeVisible()
  expect(screen.queryByLabelText("Submission scope")).toBeNull()
  expect(screen.getByText("Lee")).toBeVisible()
  await user.selectOptions(screen.getByLabelText("Status"), "Returned")
  await waitFor(() =>
    expect(filters).toHaveBeenLastCalledWith(
      expect.objectContaining({ view: "forMe", status: "Returned" })
    )
  )
  await user.click(screen.getByRole("button", { name: /Trip/ }))
  expect(navigate).toHaveBeenCalledWith({
    to: "/approvals/tasks/$taskId",
    params: { taskId: "d" },
    search: { from: "submitted-for-me", assignmentId: undefined },
  })
})
function ListSession({ page }: { page: "inbox" | "mine" | "detail" | "history" }) {
  const lists = useApprovalLists()
  return (
    <ApprovalLists.Provider value={lists}>
      {page !== "detail" && <ApprovalWorkspace key={page} view={page} />}
    </ApprovalLists.Provider>
  )
}
it("restores inbox filters on return without affecting submissions", async () => {
  const user = userEvent.setup()
  const { rerender } = render(<ListSession page="inbox" />)
  await user.click(screen.getByRole("button", { name: "Filters" }))
  await user.type(screen.getByLabelText("Source"), "People")
  await user.click(screen.getByRole("button", { name: "Overdue 1" }))
  rerender(<ListSession page="detail" />)
  rerender(<ListSession page="mine" />)
  expect(screen.getByRole("button", { name: "Filters" })).toHaveAttribute("aria-expanded", "false")
  rerender(<ListSession page="inbox" />)
  expect(screen.getByLabelText("Source")).toHaveValue("People")
  expect(screen.getByRole("button", { name: "Overdue 1" })).toHaveAttribute("aria-pressed", "true")
  await user.click(screen.getByRole("button", { name: "Clear filters" }))
  expect(screen.getByLabelText("Source")).toHaveValue("")
})

it("keeps the past review separate from the current document status and restores filters", async () => {
  const user = userEvent.setup()
  const { rerender } = render(<ListSession page="history" />)
  expect(screen.getByRole("heading", { name: "Reviewed" })).toBeVisible()
  const row = screen.getByRole("row", { name: /Trip/ })
  for (const label of ["Accept", "In review", "Finance"]) expect(row).toHaveTextContent(label)
  expect(screen.queryByText("Overdue")).toBeNull()
  await user.selectOptions(screen.getByLabelText("Status"), "InReview")
  await waitFor(() =>
    expect(filters).toHaveBeenLastCalledWith(
      expect.objectContaining({ view: "history", status: "InReview" })
    )
  )
  await user.click(screen.getByRole("button", { name: /Trip/ }))
  expect(navigate).toHaveBeenLastCalledWith({
    to: "/approvals/tasks/$taskId",
    params: { taskId: "d" },
    search: { from: "reviewed", assignmentId: "past" },
  })
  rerender(<ListSession page="mine" />)
  expect(screen.getByLabelText("Status")).toHaveValue("")
  rerender(<ListSession page="history" />)
  expect(screen.getByLabelText("Status")).toHaveValue("InReview")
})
