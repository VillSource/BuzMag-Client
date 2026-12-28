// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { ApprovalTasksTable } from "@/components/approvals/approval-tasks-table"

function createTask(overrides?: Partial<WorkflowTaskDto>): WorkflowTaskDto {
  return {
    taskRefId: "task-1",
    instanceId: "inst-1",
    definitionId: "def-1",
    workflowVersion: 1,
    assignmentRefId: "assign-1",
    activityExecutionId: "act-1",
    correlationId: "corr-1",
    sourceName: "Finance",
    objectType: "Expense",
    documentId: "doc-1",
    documentNumber: "EXP-55",
    title: "Flight Ticket",
    sourceUrl: "/finance/exp/1",
    documentSnapshot: null,
    ownerUserId: "u-owner",
    initiatorUserId: "u-init",
    assigneeUserId: "u-assignee",
    message: null,
    executionStatus: "Running",
    assignmentStatus: "Pending",
    businessStatus: "In Review",
    openReviewCount: 1,
    actionTaken: null,
    completedByUserId: null,
    cancellationReason: "Duplicate submission",
    createdAtUtc: "2026-03-11T09:00:00Z",
    closedAtUtc: "2026-03-12T15:00:00Z",
    ...overrides,
  }
}

describe("ApprovalTasksTable", () => {
  afterEach(() => {
    cleanup()
  })

  it("renders awaiting mode headers without Closed column and selects rows via click and keyboard", async () => {
    const user = userEvent.setup()
    const onSelectTask = vi.fn()
    const task = createTask()

    render(
      <ApprovalTasksTable
        tasks={[task]}
        mode="awaiting"
        resolveUserName={(id) => `User ${id}`}
        onSelectTask={onSelectTask}
      />
    )

    expect(screen.getByRole("columnheader", { name: "Owner" })).toBeInTheDocument()
    expect(screen.queryByRole("columnheader", { name: "Closed" })).not.toBeInTheDocument()
    expect(screen.getByText("Flight Ticket")).toBeInTheDocument()
    expect(screen.getByText("EXP-55")).toBeInTheDocument()
    expect(screen.getByText("User u-owner")).toBeInTheDocument()
    expect(screen.getByText("Pending")).toBeInTheDocument()
    expect(screen.getByText("Duplicate submission")).toBeInTheDocument()

    const row = screen.getByText("Flight Ticket").closest("tr")
    expect(row).not.toBeNull()
    if (!row) return

    await user.click(row)
    row.focus()
    await user.keyboard("{Enter}")
    await user.keyboard(" ")
    await user.keyboard("{ArrowDown}")

    expect(onSelectTask).toHaveBeenCalledTimes(3)
  })

  it("renders my-tasks mode with Assignee and Closed columns and Unassigned fallback", () => {
    render(
      <ApprovalTasksTable
        tasks={[createTask({ assigneeUserId: null, assignmentStatus: "Pending" })]}
        mode="my-tasks"
        resolveUserName={(id) => `User ${id}`}
        onSelectTask={vi.fn()}
      />
    )

    expect(screen.getByRole("columnheader", { name: "Assignee" })).toBeInTheDocument()
    expect(screen.getByRole("columnheader", { name: "Closed" })).toBeInTheDocument()
    expect(screen.getByText("Unassigned")).toBeInTheDocument()
    expect(screen.getByText("Running")).toBeInTheDocument()
  })
})
