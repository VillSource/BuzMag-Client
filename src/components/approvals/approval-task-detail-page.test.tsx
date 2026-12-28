// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { ApprovalTaskDetailPage } from "@/components/approvals/approval-task-detail-page"

const mockNavigate = vi.fn()
const mockUseApprovalTaskResolver = vi.fn()
const mockGetUserSummary = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-approval-queries", () => ({
  useApprovalTaskResolver: (taskId: string, assignmentId?: string) =>
    mockUseApprovalTaskResolver(taskId, assignmentId),
  useApprovalUserActionsQuery: () => ({
    data: [],
    isLoading: false,
    isError: false,
    isSuccess: true,
    isFetching: false,
    isRefetching: false,
    error: null,
    refetch: vi.fn(),
  }),
}))

vi.mock("@/hooks/use-approval-mutations", () => ({
  useTriggerApprovalActionMutation: () => ({
    mutate: vi.fn(),
    isPending: false,
  }),
}))

vi.mock("@/hooks/use-chat-users", () => ({
  useTenantUsersDirectory: () => ({
    getUserSummary: (id: string) => mockGetUserSummary(id),
  }),
}))

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ signIn: vi.fn() }),
}))

function createTask(overrides?: Partial<WorkflowTaskDto>): WorkflowTaskDto {
  return {
    taskRefId: "task-1",
    instanceId: "inst-1",
    definitionId: "def-1",
    workflowVersion: 3,
    assignmentRefId: "assign-1",
    activityExecutionId: "act-1",
    correlationId: "corr-1",
    sourceName: "Finance",
    objectType: "Invoice",
    documentId: "doc-1",
    documentNumber: "INV-2026-01",
    title: "Q1 Server Hosting",
    sourceUrl: "/finance/invoices/doc-1",
    documentSnapshot: JSON.stringify({ amount: 5000 }),
    ownerUserId: "u-owner",
    initiatorUserId: "u-init",
    assigneeUserId: "u-assignee",
    message: "Please review before Friday.",
    executionStatus: "Running",
    assignmentStatus: "Pending",
    businessStatus: "Pending Approval",
    openReviewCount: 2,
    actionTaken: null,
    completedByUserId: null,
    cancellationReason: null,
    createdAtUtc: "2026-02-01T08:00:00Z",
    closedAtUtc: null,
    ...overrides,
  }
}

describe("ApprovalTaskDetailPage", () => {
  beforeEach(() => {
    mockGetUserSummary.mockImplementation((id: string) => ({ name: `User ${id}` }))
    mockUseApprovalTaskResolver.mockReturnValue({
      task: createTask(),
      isLoading: false,
      isError: false,
      error: null,
      isRefetching: false,
      refetchTask: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders skeleton rows while loading", () => {
    mockUseApprovalTaskResolver.mockReturnValue({
      task: undefined,
      isLoading: true,
      isError: false,
      error: null,
      isRefetching: false,
      refetchTask: vi.fn(),
    })

    const { container } = render(<ApprovalTaskDetailPage taskId="task-1" />)
    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(12)
  })

  it("renders error state with back button and retries task fetch", async () => {
    const user = userEvent.setup()
    const refetchTask = vi.fn()
    mockUseApprovalTaskResolver.mockReturnValue({
      task: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Failed to fetch task"),
      isRefetching: false,
      refetchTask,
    })

    render(<ApprovalTaskDetailPage taskId="task-1" fromList="my-tasks" />)

    expect(screen.getByText("Failed to fetch task")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Try again" }))
    expect(refetchTask).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Back to My Tasks" }))
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/approvals/my-tasks" })
  })

  it("renders Task not found empty state when resolver returns no task", async () => {
    const user = userEvent.setup()
    mockUseApprovalTaskResolver.mockReturnValue({
      task: undefined,
      isLoading: false,
      isError: false,
      error: null,
      isRefetching: false,
      refetchTask: vi.fn(),
    })

    render(<ApprovalTaskDetailPage taskId="missing-task" />)

    expect(screen.getByText("Task not found")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Back to Awaiting My Action" }))
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/approvals/awaiting" })
  })

  it("renders task details, cancellation alert, and handles navigation buttons", async () => {
    const user = userEvent.setup()
    const refetchTask = vi.fn()
    mockUseApprovalTaskResolver.mockReturnValue({
      task: createTask({ cancellationReason: "Superseded by revised invoice" }),
      isLoading: false,
      isError: false,
      error: null,
      isRefetching: false,
      refetchTask,
    })

    render(<ApprovalTaskDetailPage taskId="task-1" assignmentId="assign-1" fromList="awaiting" />)

    expect(mockUseApprovalTaskResolver).toHaveBeenCalledWith("task-1", "assign-1")
    expect(screen.getByRole("heading", { name: "Q1 Server Hosting" })).toBeInTheDocument()
    expect(screen.getByText("Cancellation reason")).toBeInTheDocument()
    expect(screen.getByText("Superseded by revised invoice")).toBeInTheDocument()
    expect(screen.getByText("User u-owner")).toBeInTheDocument()
    expect(screen.getByText("Document Summary")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Open source document" }))
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/finance/invoices/doc-1" })

    await user.click(screen.getByRole("button", { name: "View workflow run" }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/workflows/running/$instanceId",
      params: { instanceId: "inst-1" },
    })

    await user.click(screen.getByRole("button", { name: "Refresh" }))
    expect(refetchTask).toHaveBeenCalledTimes(1)
  })
})
