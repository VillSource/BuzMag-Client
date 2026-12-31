// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ApprovalTaskDetailRoutePage,
  ApprovalsLayoutRoute,
  AwaitingTasksRoutePage,
  MyTasksRoutePage,
  SubmittedForMeRoutePage,
} from "@/components/approvals/routes/approval-route-pages"

vi.mock("@/hooks/use-approval-scope", () => ({
  useApprovalScope: () => ({ scope: { tenantId: "t", userId: "u" } }),
}))
vi.mock("@tanstack/react-router", () => ({
  useLocation: () => "/approvals/awaiting",
  Outlet: () => <div data-testid="router-outlet">Outlet Content</div>,
  useParams: () => ({ taskId: "task-123" }),
  useSearch: () => ({ from: "my-tasks", assignmentId: "assign-456" }),
}))

vi.mock("@/components/approvals/approval-workspace", () => ({
  ApprovalWorkspace: ({ view }: { view: string }) => <div data-testid={view + "-workspace"} />,
}))
vi.mock("@/components/approvals/approval-task-detail-page", () => ({
  ApprovalTaskDetailPage: ({
    documentRefId,
    reviewRefId,
    fromList,
  }: {
    documentRefId: string
    reviewRefId?: string
    fromList?: string
  }) => (
    <div data-testid="detail-page">
      {documentRefId}|{reviewRefId ?? ""}|{fromList ?? ""}
    </div>
  ),
}))

describe("approval-route-pages", () => {
  afterEach(() => {
    cleanup()
  })

  it("provides a shrinkable scroll container inside the fixed-height shell", () => {
    render(<ApprovalsLayoutRoute />)
    const outlet = screen.getByTestId("router-outlet")
    expect(outlet).toHaveTextContent("Outlet Content")
    expect(outlet.parentElement).toHaveClass("min-h-0", "flex-1", "overflow-y-auto")
  })

  it("renders AwaitingTasksWorkspace in AwaitingTasksRoutePage", () => {
    render(<AwaitingTasksRoutePage />)
    expect(screen.getByTestId("inbox-workspace")).toBeInTheDocument()
  })

  it("renders MyTasksWorkspace in MyTasksRoutePage", () => {
    render(<MyTasksRoutePage />)
    expect(screen.getByTestId("mine-workspace")).toBeInTheDocument()
  })

  it("opens the dedicated submitted-for-me list", () => {
    render(<SubmittedForMeRoutePage />)
    expect(screen.getByTestId("forMe-workspace")).toBeInTheDocument()
  })

  it("forwards route params and search to ApprovalTaskDetailPage", () => {
    render(<ApprovalTaskDetailRoutePage />)
    expect(screen.getByTestId("detail-page")).toHaveTextContent("task-123|assign-456|my-tasks")
  })
})
