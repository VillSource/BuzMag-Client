// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { ApprovalTasksMobileList } from "@/components/approvals/approval-tasks-mobile-list"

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
    documentNumber: "PO-100",
    title: "Monitor Purchase",
    sourceUrl: "/po/100",
    documentSnapshot: null,
    ownerUserId: "u-owner",
    initiatorUserId: "u-init",
    assigneeUserId: "u-assignee",
    message: null,
    executionStatus: "Running",
    assignmentStatus: "Pending",
    businessStatus: "In Review",
    openReviewCount: 1,
    actionTaken: "Approve",
    completedByUserId: null,
    cancellationReason: null,
    createdAtUtc: "2026-03-10T10:00:00Z",
    closedAtUtc: null,
    ...overrides,
  }
}

describe("ApprovalTasksMobileList", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders awaiting mode with owner, assignment status, cancellation reason, and invokes onSelectTask", async () => {
    const user = userEvent.setup()
    const onSelectTask = vi.fn()
    const task = createTask({ cancellationReason: "Budget hold" })

    render(
      <ApprovalTasksMobileList
        tasks={[task]}
        mode="awaiting"
        resolveUserName={(id) => `Person ${id}`}
        onSelectTask={onSelectTask}
      />
    )

    expect(screen.getByText("Monitor Purchase")).toBeInTheDocument()
    expect(screen.getByText("PO-100")).toBeInTheDocument()
    expect(screen.getByText("Pending")).toBeInTheDocument()
    expect(screen.queryByText("Running")).not.toBeInTheDocument()
    expect(screen.getByText("In Review")).toBeInTheDocument()
    expect(screen.getByText("Approve")).toBeInTheDocument()
    expect(screen.getByText("Purchasing")).toBeInTheDocument()
    expect(screen.getByText("Budget hold")).toBeInTheDocument()
    expect(screen.getByText("Owner: Person u-owner")).toBeInTheDocument()

    await user.click(screen.getByRole("button"))
    expect(onSelectTask).toHaveBeenCalledWith(task)
  })

  it("falls back to execution status in awaiting mode when assignmentStatus is null", () => {
    render(
      <ApprovalTasksMobileList
        tasks={[createTask({ assignmentStatus: null })]}
        mode="awaiting"
        resolveUserName={(id) => `Person ${id}`}
        onSelectTask={vi.fn()}
      />
    )

    expect(screen.getByText("Running")).toBeInTheDocument()
  })

  it("renders my-tasks mode with assignee fallback to Unassigned and execution status", () => {
    render(
      <ApprovalTasksMobileList
        tasks={[createTask({ assigneeUserId: null, documentNumber: null })]}
        mode="my-tasks"
        resolveUserName={(id) => `Person ${id}`}
        onSelectTask={vi.fn()}
      />
    )

    expect(screen.getByText("doc-1")).toBeInTheDocument()
    expect(screen.getByText("Running")).toBeInTheDocument()
    expect(screen.getByText("Assignee: Unassigned")).toBeInTheDocument()
  })
})
