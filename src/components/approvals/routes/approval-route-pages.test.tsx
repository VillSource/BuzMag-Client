// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  ApprovalTaskDetailRoutePage,
  ApprovalsLayoutRoute,
  AwaitingTasksRoutePage,
  MyTasksRoutePage,
} from "@/components/approvals/routes/approval-route-pages"

vi.mock("@tanstack/react-router", () => ({
  Outlet: () => <div data-testid="router-outlet">Outlet Content</div>,
  useParams: () => ({ taskId: "task-123" }),
  useSearch: () => ({ from: "my-tasks", assignmentId: "assign-456" }),
}))

vi.mock("@/components/approvals/awaiting-tasks-workspace", () => ({
  AwaitingTasksWorkspace: () => <div data-testid="awaiting-workspace" />,
}))

vi.mock("@/components/approvals/my-tasks-workspace", () => ({
  MyTasksWorkspace: () => <div data-testid="my-tasks-workspace" />,
}))

vi.mock("@/components/approvals/approval-task-detail-page", () => ({
  ApprovalTaskDetailPage: ({
    taskId,
    assignmentId,
    fromList,
  }: {
    taskId: string
    assignmentId?: string
    fromList?: string
  }) => (
    <div data-testid="detail-page">
      {taskId}|{assignmentId ?? ""}|{fromList ?? ""}
    </div>
  ),
}))

describe("approval-route-pages", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders Outlet in ApprovalsLayoutRoute", () => {
    render(<ApprovalsLayoutRoute />)
    expect(screen.getByTestId("router-outlet")).toHaveTextContent("Outlet Content")
  })

  it("renders AwaitingTasksWorkspace in AwaitingTasksRoutePage", () => {
    render(<AwaitingTasksRoutePage />)
    expect(screen.getByTestId("awaiting-workspace")).toBeInTheDocument()
  })

  it("renders MyTasksWorkspace in MyTasksRoutePage", () => {
    render(<MyTasksRoutePage />)
    expect(screen.getByTestId("my-tasks-workspace")).toBeInTheDocument()
  })

  it("forwards route params and search to ApprovalTaskDetailPage", () => {
    render(<ApprovalTaskDetailRoutePage />)
    expect(screen.getByTestId("detail-page")).toHaveTextContent("task-123|assign-456|my-tasks")
  })
})
