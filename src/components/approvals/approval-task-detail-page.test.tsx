// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import "@/lib/i18n"
afterEach(cleanup)
import { ApprovalTaskDetailPage } from "./approval-task-detail-page"
import userEvent from "@testing-library/user-event"
const navigate = vi.fn()
vi.mock("@tanstack/react-router", () => ({ useNavigate: () => navigate }))
vi.mock("@/hooks/use-approval-queries", () => ({
  useApprovalDocument: () => ({
    detail: {
      isSuccess: true,
      data: {
        documentRefId: "d",
        documentNo: "ABC",
        title: "Trip",
        status: "Approved",
        payload: { amount: 10 },
        resultPayload: null,
        sourceUrl: "//unsafe.com",
        stages: [],
        attempts: [{ documentRefId: "old", attemptNo: 1, status: "Rejected" }],
      },
    },
    actions: {
      isSuccess: true,
      data: {
        documentRefId: "d",
        reviewRefId: "r",
        canAct: true,
        actions: [{ action: "Approve", isCustom: false }],
      },
    },
    logs: { isSuccess: true, data: [] },
  }),
  useLatestApproval: () => ({
    refetch: async () => ({ isSuccess: true, data: { documentRefId: "new" } }),
  }),
}))
const mutate = vi.fn()
vi.mock("@/hooks/use-approval-mutations", () => ({ useApprovalMutation: () => ({ mutate }) }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
it.each([true, false])(
  "updates the review origin only for applied decisions (%s)",
  async (applied) => {
    navigate.mockClear()
    const user = userEvent.setup()
    mutate.mockImplementationOnce((_, options) => options.onSuccess(applied))
    render(<ApprovalTaskDetailPage documentRefId="d" fromList="inbox" />)
    await user.click(screen.getByText("Approve"))
    await user.click(screen.getByRole("button", { name: "Approve" }))
    if (!applied) {
      expect(navigate).not.toHaveBeenCalled()
      return
    }
    expect(navigate).toHaveBeenCalledWith({
      to: "/approvals/tasks/$taskId",
      params: { taskId: "d" },
      search: { from: "reviewed", assignmentId: "r" },
      replace: true,
    })
  }
)
it("shows the document and safely navigates attempts without stale review context", async () => {
  const user = userEvent.setup()
  render(<ApprovalTaskDetailPage documentRefId="d" reviewRefId="r" fromList="sent" />)
  expect(screen.getByRole("heading", { level: 1, name: "Trip" })).toBeVisible()
  const data = screen.getByRole("button", { name: "Document data" })
  const stages = screen.getByRole("heading", { name: "Review stages" })
  const activity = screen.getByRole("tab", { name: "Activity" })
  expect(data).toAppearBefore(stages)
  expect(stages).toAppearBefore(activity)
  expect(activity).toHaveAttribute("aria-selected", "true")
  expect(screen.getAllByRole("tab")).toHaveLength(2)
  expect(screen.queryByText("amount")).toBeNull()
  await user.click(data)
  expect(screen.getByText("amount")).toBeVisible()
  expect(screen.queryByRole("link")).toBeNull()
  await user.click(screen.getByRole("tab", { name: "Attempts" }))
  expect(stages).toBeVisible()
  await user.click(screen.getByRole("button", { name: /Attempt 1/ }))
  expect(navigate).toHaveBeenCalledWith({
    to: "/approvals/tasks/$taskId",
    params: { taskId: "old" },
    search: { from: "sent" },
  })
  await user.click(screen.getByText("Open latest submission"))
  expect(navigate).toHaveBeenLastCalledWith(expect.objectContaining({ params: { taskId: "new" } }))
})

it.each([
  ["reviewed", "Reviewed", "/approvals/reviewed"],
  ["sent", "Sent", "/approvals/sent"],
  ["delegated", "Delegated", "/approvals/delegated"],
  ["inbox", "Inbox", "/approvals/inbox"],
  [undefined, "Inbox", "/approvals/inbox"],
] as const)("returns from %s to the correct approval list", async (fromList, label, to) => {
  const user = userEvent.setup()
  render(<ApprovalTaskDetailPage documentRefId="d" fromList={fromList} />)
  await user.click(screen.getByRole("button", { name: "Back to " + label }))
  expect(navigate).toHaveBeenLastCalledWith({ to })
})
