// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import type { WorkflowTaskDtoExecutionStatusEnumKey } from "@/api/generated/types/WorkflowTaskDto"
import {
  ApprovalAssignmentStatusBadge,
  ApprovalBusinessStatusBadge,
  ApprovalDecisionBadge,
  ApprovalStatusBadge,
} from "@/components/approvals/approval-status-badges"

describe("approval-status-badges", () => {
  afterEach(() => {
    cleanup()
  })

  it.each<WorkflowTaskDtoExecutionStatusEnumKey>([
    "Starting",
    "Running",
    "Completed",
    "Cancelled",
    "Failed",
  ])("renders execution status badge for %s", (status) => {
    render(<ApprovalStatusBadge status={status} className="custom-class" />)
    const badge = screen.getByText(status)
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveClass("custom-class")
  })

  it("returns null for empty or whitespace assignment status", () => {
    const { container, rerender } = render(<ApprovalAssignmentStatusBadge status={null} />)
    expect(container).toBeEmptyDOMElement()

    rerender(<ApprovalAssignmentStatusBadge status={undefined} />)
    expect(container).toBeEmptyDOMElement()

    rerender(<ApprovalAssignmentStatusBadge status="   " />)
    expect(container).toBeEmptyDOMElement()
  })

  it("renders trimmed assignment status for known and unknown values", () => {
    const { rerender } = render(<ApprovalAssignmentStatusBadge status="  Pending  " />)
    expect(screen.getByText("Pending")).toBeInTheDocument()

    rerender(<ApprovalAssignmentStatusBadge status="Escalated" />)
    expect(screen.getByText("Escalated")).toBeInTheDocument()
  })

  it("renders business status badge only when non-empty", () => {
    const { container, rerender } = render(<ApprovalBusinessStatusBadge status="  " />)
    expect(container).toBeEmptyDOMElement()

    rerender(<ApprovalBusinessStatusBadge status="  Awaiting CFO  " />)
    expect(screen.getByText("Awaiting CFO")).toBeInTheDocument()
  })

  it("returns null for empty decision badge and renders approve/reject/custom decisions", () => {
    const { container, rerender } = render(<ApprovalDecisionBadge actionTaken="" />)
    expect(container).toBeEmptyDOMElement()

    rerender(<ApprovalDecisionBadge actionTaken="Reject" />)
    expect(screen.getByText("Reject")).toHaveClass("text-destructive")

    rerender(<ApprovalDecisionBadge actionTaken="Approve" />)
    expect(screen.getByText("Approve")).toHaveClass("text-emerald-700")

    rerender(<ApprovalDecisionBadge actionTaken="Return for revision" />)
    expect(screen.getByText("Return for revision")).toHaveClass("text-primary")
  })
})
