// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PagedResponseOfWorkflowTaskDto } from "@/api/generated/types/PagedResponseOfWorkflowTaskDto"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { ApprovalTasksViewport } from "@/components/approvals/approval-tasks-viewport"

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ signIn: vi.fn() }),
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
    objectType: "PO",
    documentId: "doc-1",
    documentNumber: "PO-1",
    title: "Office Chairs",
    sourceUrl: "/po/1",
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
    createdAtUtc: "2026-03-15T10:00:00Z",
    closedAtUtc: null,
    ...overrides,
  }
}

function createPagedData(items: WorkflowTaskDto[]): PagedResponseOfWorkflowTaskDto {
  return {
    items,
    pageNumber: 2,
    pageSize: 10,
    totalCount: 25,
    totalPages: 3,
    hasPrevious: true,
    hasNext: true,
  }
}

describe("ApprovalTasksViewport", () => {
  afterEach(() => {
    cleanup()
  })

  it("prioritizes loading skeleton over error and data", () => {
    const { container } = render(
      <ApprovalTasksViewport
        mode="awaiting"
        data={createPagedData([createTask()])}
        pageNumber={1}
        pageSize={20}
        isLoading
        isFetching
        isError
        error={new Error("Boom")}
        emptyTitle="Empty"
        emptyDescription="None"
        resolveUserName={() => "Alice"}
        onRetry={vi.fn()}
        onSelectTask={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
      />
    )

    expect(container.querySelectorAll('[data-slot="skeleton"]')).toHaveLength(18)
    expect(screen.queryByText("Boom")).not.toBeInTheDocument()
  })

  it("renders error state and triggers retry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <ApprovalTasksViewport
        mode="awaiting"
        data={undefined}
        pageNumber={1}
        pageSize={20}
        isLoading={false}
        isFetching={false}
        isError
        error={new Error("Network error")}
        emptyTitle="Empty"
        emptyDescription="None"
        resolveUserName={() => "Alice"}
        onRetry={onRetry}
        onSelectTask={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
      />
    )

    expect(screen.getByText("Network error")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Try again" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders empty state when data is undefined or items is empty", () => {
    const { rerender } = render(
      <ApprovalTasksViewport
        mode="awaiting"
        data={undefined}
        pageNumber={1}
        pageSize={20}
        isLoading={false}
        isFetching={false}
        isError={false}
        error={null}
        emptyTitle="No pending tasks"
        emptyDescription="All caught up."
        resolveUserName={() => "Alice"}
        onRetry={vi.fn()}
        onSelectTask={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
      />
    )

    expect(screen.getByText("No pending tasks")).toBeInTheDocument()
    expect(screen.getByText("All caught up.")).toBeInTheDocument()

    rerender(
      <ApprovalTasksViewport
        mode="awaiting"
        data={createPagedData([])}
        pageNumber={1}
        pageSize={20}
        isLoading={false}
        isFetching={false}
        isError={false}
        error={null}
        emptyTitle="No pending tasks"
        emptyDescription="All caught up."
        resolveUserName={() => "Alice"}
        onRetry={vi.fn()}
        onSelectTask={vi.fn()}
        onPageChange={vi.fn()}
        onPageSizeChange={vi.fn()}
      />
    )

    expect(screen.getByText("No pending tasks")).toBeInTheDocument()
  })

  it("renders table, mobile list, and pagination bar with wired handlers", async () => {
    const user = userEvent.setup()
    const onSelectTask = vi.fn()
    const onPageChange = vi.fn()
    const task = createTask()

    render(
      <ApprovalTasksViewport
        mode="awaiting"
        data={createPagedData([task])}
        pageNumber={1}
        pageSize={20}
        isLoading={false}
        isFetching={false}
        isError={false}
        error={null}
        emptyTitle="Empty"
        emptyDescription="None"
        resolveUserName={() => "Alice"}
        onRetry={vi.fn()}
        onSelectTask={onSelectTask}
        onPageChange={onPageChange}
        onPageSizeChange={vi.fn()}
      />
    )

    expect(screen.getAllByText("Office Chairs")).toHaveLength(2)
    await user.click(screen.getByRole("button", { name: "Prev" }))
    await user.click(screen.getByRole("button", { name: "Next" }))

    expect(onPageChange).toHaveBeenNthCalledWith(1, 1)
    expect(onPageChange).toHaveBeenNthCalledWith(2, 3)

    const mobileButton = screen.getByRole("button", { name: /Office Chairs/i })
    await user.click(mobileButton)
    expect(onSelectTask).toHaveBeenCalledWith(task)
  })
})
