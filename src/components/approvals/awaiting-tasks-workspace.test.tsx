// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { AwaitingTasksWorkspace } from "@/components/approvals/awaiting-tasks-workspace"

const mockNavigate = vi.fn()
const mockUseAwaitingApprovalTasksQuery = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-approval-queries", () => ({
  useAwaitingApprovalTasksQuery: (params: { pageNumber: number; pageSize: number }) =>
    mockUseAwaitingApprovalTasksQuery(params),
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
    taskRefId: "task-42",
    instanceId: "inst-42",
    definitionId: "def-1",
    workflowVersion: 1,
    assignmentRefId: "assign-42",
    activityExecutionId: "act-1",
    correlationId: "corr-1",
    sourceName: "Purchasing",
    objectType: "PO",
    documentId: "doc-42",
    documentNumber: "PO-42",
    title: "Laptop Refresh",
    sourceUrl: "/po/42",
    documentSnapshot: null,
    ownerUserId: "u-owner",
    initiatorUserId: "u-init",
    assigneeUserId: "u-assignee",
    message: null,
    executionStatus: "Running",
    assignmentStatus: "Pending",
    businessStatus: null,
    openReviewCount: 1,
    actionTaken: null,
    completedByUserId: null,
    cancellationReason: null,
    createdAtUtc: "2026-03-18T10:00:00Z",
    closedAtUtc: null,
    ...overrides,
  }
}

describe("AwaitingTasksWorkspace", () => {
  beforeEach(() => {
    mockUseAwaitingApprovalTasksQuery.mockReturnValue({
      data: {
        items: [createTask()],
        pageNumber: 1,
        pageSize: 20,
        totalCount: 12,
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

  it("renders heading, total count badge, and triggers refetch on Refresh", async () => {
    const user = userEvent.setup()

    render(<AwaitingTasksWorkspace />)

    expect(screen.getByRole("heading", { name: "Awaiting My Action" })).toBeInTheDocument()
    expect(screen.getByText("12")).toBeInTheDocument()
    expect(mockUseAwaitingApprovalTasksQuery).toHaveBeenCalledWith({
      pageNumber: 1,
      pageSize: 20,
    })

    await user.click(screen.getByRole("button", { name: "Refresh" }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("hides total count badge when empty and disables Refresh while refetching", () => {
    mockUseAwaitingApprovalTasksQuery.mockReturnValue({
      data: {
        items: [],
        pageNumber: 1,
        pageSize: 20,
        totalCount: 0,
        totalPages: 0,
        hasPrevious: false,
        hasNext: false,
      },
      isLoading: false,
      isFetching: true,
      isRefetching: true,
      isError: false,
      error: null,
      refetch: mockRefetch,
    })

    render(<AwaitingTasksWorkspace />)

    expect(screen.getByText("Nothing is waiting for your action")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Refresh" })).toBeDisabled()
  })

  it("navigates to task detail with from=awaiting and assignmentId on selection", async () => {
    const user = userEvent.setup()

    render(<AwaitingTasksWorkspace />)

    await user.click(screen.getByRole("button", { name: /Laptop Refresh/i }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/approvals/tasks/$taskId",
      params: { taskId: "task-42" },
      search: {
        from: "awaiting",
        assignmentId: "assign-42",
      },
    })
  })
})
