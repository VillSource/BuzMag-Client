// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { MyTasksWorkspace } from "@/components/approvals/my-tasks-workspace"

const mockNavigate = vi.fn()
const mockUseMyApprovalTasksQuery = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-approval-queries", () => ({
  useMyApprovalTasksQuery: (params: { status: string; pageNumber: number; pageSize: number }) =>
    mockUseMyApprovalTasksQuery(params),
}))

vi.mock("@/hooks/use-chat-users", () => ({
  useTenantUsersDirectory: () => ({
    getUserSummary: (id: string) => ({ name: `User ${id}` }),
  }),
}))

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ signIn: vi.fn() }),
}))

function createTask(overrides?: Partial<WorkflowTaskDto>): WorkflowTaskDto {
  return {
    taskRefId: "task-9",
    instanceId: "inst-9",
    definitionId: "def-1",
    workflowVersion: 1,
    assignmentRefId: null,
    activityExecutionId: "act-1",
    correlationId: "corr-1",
    sourceName: "Finance",
    objectType: "Invoice",
    documentId: "doc-9",
    documentNumber: "INV-9",
    title: "Cloud Hosting",
    sourceUrl: "/finance/inv/9",
    documentSnapshot: null,
    ownerUserId: "u-owner",
    initiatorUserId: "u-init",
    assigneeUserId: null,
    message: null,
    executionStatus: "Running",
    assignmentStatus: null,
    businessStatus: null,
    openReviewCount: 0,
    actionTaken: null,
    completedByUserId: null,
    cancellationReason: null,
    createdAtUtc: "2026-03-19T10:00:00Z",
    closedAtUtc: null,
    ...overrides,
  }
}

describe("MyTasksWorkspace", () => {
  beforeEach(() => {
    mockUseMyApprovalTasksQuery.mockReturnValue({
      data: {
        items: [createTask()],
        pageNumber: 1,
        pageSize: 20,
        totalCount: 1,
        totalPages: 1,
        hasPrevious: false,
        hasNext: false,
      },
      isLoading: false,
      isFetching: false,
      isRefetching: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders heading, all 6 status tabs, and switches filter resetting pageNumber to 1", async () => {
    const user = userEvent.setup()

    render(<MyTasksWorkspace />)

    expect(screen.getByRole("heading", { name: "My Tasks" })).toBeInTheDocument()
    for (const label of ["All", "Starting", "Running", "Completed", "Cancelled", "Failed"]) {
      expect(screen.getByRole("tab", { name: label })).toBeInTheDocument()
    }
    expect(mockUseMyApprovalTasksQuery).toHaveBeenCalledWith({
      status: "all",
      pageNumber: 1,
      pageSize: 20,
    })

    await user.click(screen.getByRole("tab", { name: "Completed" }))
    expect(mockUseMyApprovalTasksQuery).toHaveBeenLastCalledWith({
      status: "Completed",
      pageNumber: 1,
      pageSize: 20,
    })
  })

  it("navigates to task detail with from=my-tasks and undefined assignmentId when null", async () => {
    const user = userEvent.setup()

    render(<MyTasksWorkspace />)

    await user.click(screen.getByRole("button", { name: /Cloud Hosting/i }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/approvals/tasks/$taskId",
      params: { taskId: "task-9" },
      search: {
        from: "my-tasks",
        assignmentId: undefined,
      },
    })
  })

  it("triggers refetch on Refresh click and disables it while refetching", async () => {
    const user = userEvent.setup()

    const { rerender } = render(<MyTasksWorkspace />)
    await user.click(screen.getByRole("button", { name: "Refresh" }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)

    mockUseMyApprovalTasksQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isFetching: true,
      isRefetching: true,
      isError: false,
      error: null,
      refetch: mockRefetch,
    })

    rerender(<MyTasksWorkspace />)
    expect(screen.getByRole("button", { name: "Refresh" })).toBeDisabled()
  })
})
