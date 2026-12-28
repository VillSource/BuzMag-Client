// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import {
  TaskDetailTopBar,
  TaskHeaderCard,
  TaskMetadataCard,
} from "@/components/approvals/approval-task-detail-sections"

function createTask(overrides?: Partial<WorkflowTaskDto>): WorkflowTaskDto {
  return {
    taskRefId: "task-1",
    instanceId: "inst-99",
    definitionId: "def-1",
    workflowVersion: 2,
    assignmentRefId: "assign-7",
    activityExecutionId: "act-1",
    correlationId: "corr-1",
    sourceName: "HR",
    objectType: "LeaveRequest",
    documentId: "doc-77",
    documentNumber: "LR-77",
    title: "Annual Leave",
    sourceUrl: "/hr/leave/doc-77",
    documentSnapshot: null,
    ownerUserId: "u-owner",
    initiatorUserId: "u-init",
    assigneeUserId: "u-assignee",
    message: "Two weeks in July",
    executionStatus: "Running",
    assignmentStatus: "Pending",
    businessStatus: "Submitted",
    openReviewCount: 1,
    actionTaken: "Approve",
    completedByUserId: "u-done",
    cancellationReason: null,
    createdAtUtc: "2026-03-01T09:00:00Z",
    closedAtUtc: "2026-03-02T12:00:00Z",
    ...overrides,
  }
}

describe("approval-task-detail-sections", () => {
  afterEach(() => {
    cleanup()
  })

  describe("TaskDetailTopBar", () => {
    it("shows Open source document for safe relative URL and wires callbacks", async () => {
      const user = userEvent.setup()
      const onBack = vi.fn()
      const onRefresh = vi.fn()
      const onOpenSource = vi.fn()
      const onOpenWorkflow = vi.fn()

      render(
        <TaskDetailTopBar
          task={createTask({ sourceUrl: "/hr/leave/doc-77" })}
          backLabel="Back to Inbox"
          isRefetching={false}
          onBack={onBack}
          onRefresh={onRefresh}
          onOpenSource={onOpenSource}
          onOpenWorkflow={onOpenWorkflow}
        />
      )

      await user.click(screen.getByRole("button", { name: "Back to Inbox" }))
      await user.click(screen.getByRole("button", { name: "Refresh" }))
      await user.click(screen.getByRole("button", { name: "Open source document" }))
      await user.click(screen.getByRole("button", { name: "View workflow run" }))

      expect(onBack).toHaveBeenCalledTimes(1)
      expect(onRefresh).toHaveBeenCalledTimes(1)
      expect(onOpenSource).toHaveBeenCalledWith("/hr/leave/doc-77")
      expect(onOpenWorkflow).toHaveBeenCalledWith("inst-99")
    })

    it.each([
      "https://evil.example/phish",
      "//evil.example/proto",
      "javascript:alert(1)",
      "",
      null,
    ])("hides Open source document button for unsafe sourceUrl: %s", (sourceUrl) => {
      render(
        <TaskDetailTopBar
          task={createTask({ sourceUrl })}
          backLabel="Back"
          isRefetching={false}
          onBack={vi.fn()}
          onRefresh={vi.fn()}
          onOpenSource={vi.fn()}
          onOpenWorkflow={vi.fn()}
        />
      )

      expect(screen.queryByRole("button", { name: "Open source document" })).not.toBeInTheDocument()
    })

    it("disables Refresh button while refetching", () => {
      render(
        <TaskDetailTopBar
          task={createTask()}
          backLabel="Back"
          isRefetching
          onBack={vi.fn()}
          onRefresh={vi.fn()}
          onOpenSource={vi.fn()}
          onOpenWorkflow={vi.fn()}
        />
      )

      expect(screen.getByRole("button", { name: "Refresh" })).toBeDisabled()
    })
  })

  describe("TaskHeaderCard", () => {
    it("renders badges, title, document reference, and message", () => {
      render(<TaskHeaderCard task={createTask()} />)

      expect(screen.getByText("Running")).toBeInTheDocument()
      expect(screen.getByText("Pending")).toBeInTheDocument()
      expect(screen.getByText("Submitted")).toBeInTheDocument()
      expect(screen.getByText("Approve")).toBeInTheDocument()
      expect(screen.getByText("HR")).toBeInTheDocument()
      expect(screen.getByText("LeaveRequest")).toBeInTheDocument()
      expect(screen.getByRole("heading", { name: "Annual Leave" })).toBeInTheDocument()
      expect(screen.getByText("LR-77")).toBeInTheDocument()
      expect(screen.getByText("Two weeks in July")).toBeInTheDocument()
    })

    it("falls back to documentId when documentNumber is blank and omits empty message", () => {
      render(<TaskHeaderCard task={createTask({ documentNumber: "   ", message: null })} />)

      expect(screen.getByText("doc-77")).toBeInTheDocument()
      expect(screen.queryByText("Two weeks in July")).not.toBeInTheDocument()
    })
  })

  describe("TaskMetadataCard", () => {
    it("renders all populated metadata fields and normalizes openReviewCount", () => {
      render(
        <TaskMetadataCard
          task={createTask({ openReviewCount: "4" })}
          resolveUserName={(id) => (id ? `Name(${id})` : "—")}
        />
      )

      expect(screen.getByText("Name(u-owner)")).toBeInTheDocument()
      expect(screen.getByText("Name(u-init)")).toBeInTheDocument()
      expect(screen.getByText("Name(u-assignee)")).toBeInTheDocument()
      expect(screen.getByText("Name(u-done)")).toBeInTheDocument()
      expect(screen.getByText("4")).toBeInTheDocument()
      expect(screen.getByText("v2")).toBeInTheDocument()
      expect(screen.getByText("inst-99")).toBeInTheDocument()
      expect(screen.getByText("assign-7")).toBeInTheDocument()
      expect(screen.getByText("task-1")).toBeInTheDocument()
    })

    it("shows Unassigned, omits optional rows, and clamps invalid openReviewCount to 0", () => {
      render(
        <TaskMetadataCard
          task={createTask({
            assigneeUserId: null,
            completedByUserId: null,
            closedAtUtc: null,
            assignmentRefId: null,
            openReviewCount: "invalid",
          })}
          resolveUserName={(id) => (id ? `Name(${id})` : "—")}
        />
      )

      expect(screen.getByText("Unassigned")).toBeInTheDocument()
      expect(screen.queryByText("Completed By")).not.toBeInTheDocument()
      expect(screen.queryByText("Closed")).not.toBeInTheDocument()
      expect(screen.queryByText("Assignment ID")).not.toBeInTheDocument()
      expect(screen.getByText("0")).toBeInTheDocument()
    })
  })
})
