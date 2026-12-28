// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { ApprovalDetailActionsBar } from "@/components/approvals/approval-detail-actions-bar"
import type { EligibleApprovalAction } from "@/lib/approvals/approval-types"

const mockSignIn = vi.fn<() => Promise<void>>()
const mockUseApprovalUserActionsQuery = vi.fn()
const mockMutate = vi.fn()
const mockMutationState = { isPending: false }

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ signIn: mockSignIn }),
}))

vi.mock("@/hooks/use-approval-queries", () => ({
  useApprovalUserActionsQuery: (instanceId: string, enabled: boolean) =>
    mockUseApprovalUserActionsQuery(instanceId, enabled),
}))

vi.mock("@/hooks/use-approval-mutations", () => ({
  useTriggerApprovalActionMutation: () => ({
    mutate: mockMutate,
    isPending: mockMutationState.isPending,
  }),
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

function createTask(overrides?: Partial<WorkflowTaskDto>): WorkflowTaskDto {
  return {
    taskRefId: "task-1",
    instanceId: "inst-1",
    definitionId: "def-1",
    workflowVersion: 1,
    assignmentRefId: "assign-1",
    activityExecutionId: "act-1",
    correlationId: "corr-1",
    sourceName: "Purchasing",
    objectType: "PurchaseOrder",
    documentId: "doc-1",
    documentNumber: "PO-101",
    title: "Laptop Order",
    sourceUrl: "/purchasing/po/doc-1",
    documentSnapshot: null,
    ownerUserId: "user-owner",
    initiatorUserId: "user-init",
    assigneeUserId: "user-assignee",
    message: null,
    executionStatus: "Running",
    assignmentStatus: "Pending",
    businessStatus: "In Review",
    openReviewCount: 1,
    actionTaken: null,
    completedByUserId: null,
    cancellationReason: null,
    createdAtUtc: "2026-01-15T10:00:00Z",
    closedAtUtc: null,
    ...overrides,
  }
}

function createAction(overrides?: Partial<EligibleApprovalAction>): EligibleApprovalAction {
  return {
    key: "assign-1::Approve",
    eventName: "Approve",
    action: "Approve",
    assignmentRefId: "assign-1",
    uiMeta: {
      requireComment: false,
      allowComment: true,
    },
    rawMetadata: null,
    ...overrides,
  }
}

describe("ApprovalDetailActionsBar", () => {
  beforeEach(() => {
    mockMutationState.isPending = false
    mockSignIn.mockResolvedValue(undefined)
    mockUseApprovalUserActionsQuery.mockReturnValue({
      data: [createAction()],
      isLoading: false,
      isError: false,
      isSuccess: true,
      isFetching: false,
      isRefetching: false,
      error: null,
      refetch: vi.fn(),
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders nothing and disables actions query for non-actionable tasks", () => {
    const { container } = render(
      <ApprovalDetailActionsBar
        task={createTask({ executionStatus: "Completed", assignmentStatus: "Completed" })}
        onRefreshTask={vi.fn()}
      />
    )

    expect(container).toBeEmptyDOMElement()
    expect(mockUseApprovalUserActionsQuery).toHaveBeenCalledWith("inst-1", false)
  })

  it("renders skeleton placeholders while loading actions", () => {
    mockUseApprovalUserActionsQuery.mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      isSuccess: false,
      isFetching: true,
      isRefetching: false,
      error: null,
      refetch: vi.fn(),
    })

    const { container } = render(
      <ApprovalDetailActionsBar task={createTask()} onRefreshTask={vi.fn()} />
    )

    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(2)
  })

  it("renders forbidden alert with retry action on 403 error", async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    mockUseApprovalUserActionsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isSuccess: false,
      isFetching: false,
      isRefetching: false,
      error: { status: 403 },
      refetch,
    })

    render(<ApprovalDetailActionsBar task={createTask()} onRefreshTask={vi.fn()} />)

    expect(screen.getByText("Actions unavailable")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(refetch).toHaveBeenCalledTimes(1)
  })

  it("renders unauthorized alert with Sign in again button on 401 error", async () => {
    const user = userEvent.setup()
    mockUseApprovalUserActionsQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      isSuccess: false,
      isFetching: false,
      isRefetching: false,
      error: { status: 401 },
      refetch: vi.fn(),
    })

    render(<ApprovalDetailActionsBar task={createTask()} onRefreshTask={vi.fn()} />)

    expect(screen.getByText("Could not load available actions")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Sign in again" }))
    expect(mockSignIn).toHaveBeenCalledTimes(1)
  })

  it("shows empty notice and triggers both refetch and task refresh on Check again", async () => {
    const user = userEvent.setup()
    const refetch = vi.fn()
    const onRefreshTask = vi.fn()
    mockUseApprovalUserActionsQuery.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isSuccess: true,
      isFetching: false,
      isRefetching: false,
      error: null,
      refetch,
    })

    render(<ApprovalDetailActionsBar task={createTask()} onRefreshTask={onRefreshTask} />)

    expect(
      screen.getByText("No decision actions are currently available for your account on this task.")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Check again" }))
    expect(refetch).toHaveBeenCalledTimes(1)
    expect(onRefreshTask).toHaveBeenCalledTimes(1)
  })

  it("filters out actions belonging to a different assignmentRefId", () => {
    mockUseApprovalUserActionsQuery.mockReturnValue({
      data: [
        createAction({ key: "other::Approve", assignmentRefId: "assign-other", action: "Skip" }),
        createAction({ key: "doc::Return", assignmentRefId: null, action: "Return" }),
        createAction({ key: "assign-1::Reject", assignmentRefId: "assign-1", action: "Reject" }),
      ],
      isLoading: false,
      isError: false,
      isSuccess: true,
      isFetching: false,
      isRefetching: false,
      error: null,
      refetch: vi.fn(),
    })

    render(<ApprovalDetailActionsBar task={createTask()} onRefreshTask={vi.fn()} />)

    expect(screen.queryByRole("button", { name: "Skip" })).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Return" })).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Reject" })).toBeInTheDocument()
  })

  it("opens confirm modal and submits mutation payload with comment", async () => {
    const user = userEvent.setup()
    const onRefreshTask = vi.fn()

    mockMutate.mockImplementation((_payload: unknown, options?: { onSettled?: () => void }) => {
      options?.onSettled?.()
    })

    render(<ApprovalDetailActionsBar task={createTask()} onRefreshTask={onRefreshTask} />)

    await user.click(screen.getByRole("button", { name: "Approve" }))
    expect(screen.getByRole("dialog")).toBeInTheDocument()

    await user.type(screen.getByLabelText("Comment (optional)"), "Approved for Q1")
    const dialogButtons = screen.getAllByRole("button", { name: "Approve" })
    await user.click(dialogButtons[dialogButtons.length - 1])

    expect(mockMutate).toHaveBeenCalledTimes(1)
    expect(mockMutate).toHaveBeenCalledWith(
      {
        instanceId: "inst-1",
        action: "Approve",
        assignmentRefId: "assign-1",
        comment: "Approved for Q1",
      },
      expect.objectContaining({ onSettled: expect.any(Function) })
    )
    expect(onRefreshTask).toHaveBeenCalledTimes(1)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("disables action buttons while mutation is pending", () => {
    mockMutationState.isPending = true

    render(<ApprovalDetailActionsBar task={createTask()} onRefreshTask={vi.fn()} />)

    expect(screen.getByRole("button", { name: "Approve" })).toBeDisabled()
  })

  it("calls onRefreshTask when previously available actions disappear after refetch", () => {
    const onRefreshTask = vi.fn()
    const { rerender } = render(
      <ApprovalDetailActionsBar task={createTask()} onRefreshTask={onRefreshTask} />
    )

    expect(onRefreshTask).not.toHaveBeenCalled()

    mockUseApprovalUserActionsQuery.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      isSuccess: true,
      isFetching: false,
      isRefetching: false,
      error: null,
      refetch: vi.fn(),
    })

    rerender(<ApprovalDetailActionsBar task={createTask()} onRefreshTask={onRefreshTask} />)
    expect(onRefreshTask).toHaveBeenCalledTimes(1)
  })
})
