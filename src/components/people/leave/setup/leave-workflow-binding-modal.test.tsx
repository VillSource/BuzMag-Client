// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeaveWorkflowBindingDto } from "@/api/generated/types/LeaveWorkflowBindingDto"
import { LeaveWorkflowBindingModal } from "@/components/people/leave/setup/leave-workflow-binding-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-workflow-definitions", () => ({
  useWorkflowDefinitionsList: () => ({
    paged: {
      items: [{ definitionId: "wf-leave-1", name: "Leave Approval v1", version: 1 }],
    },
  }),
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveTypeLookupOptions: () => ({
    selectOptions: [{ value: "lt-1", label: "Annual Leave" }],
  }),
}))

vi.mock("@/components/shared/option-select", () => ({
  OptionSelect: ({
    value,
    onChange,
    options,
    title,
  }: {
    value: string | null
    onChange: (v: string | null) => void
    options: Array<{ value: string; label: string }>
    title?: string
  }) => (
    <select
      aria-label={title}
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
    >
      <option value="">None</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}))

vi.mock("@/components/shared/labeled-select", () => ({
  LabeledSelect: ({
    value,
    onValueChange,
    ariaLabel,
  }: {
    value: string | null
    onValueChange: (v: string | null) => void
    ariaLabel?: string
  }) => (
    <select
      aria-label={ariaLabel}
      value={value ?? ""}
      onChange={(e) => onValueChange(e.target.value || null)}
    >
      <option value="">All Leave Types</option>
      <option value="lt-1">Annual Leave</option>
    </select>
  ),
}))

describe("LeaveWorkflowBindingModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows validation error when workflow definition is missing", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <LeaveWorkflowBindingModal
        open
        binding={null}
        leaveTypes={[]}
        branchOptions={[]}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Create binding" }))
    expect(
      screen.getByText("Workflow Definition and Trigger Key are required.")
    ).toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("submits create payload with selected workflow and default trigger key", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <LeaveWorkflowBindingModal
        open
        binding={null}
        leaveTypes={[]}
        branchOptions={[]}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    await user.selectOptions(screen.getByLabelText("Workflow Definition"), "wf-leave-1")
    await user.click(screen.getByRole("button", { name: "Create binding" }))

    expect(onCreate).toHaveBeenCalledWith({
      workflowDefinitionId: "wf-leave-1",
      triggerKey: "Leave.RequestSubmitted",
      leaveTypeRefId: null,
      branchRefId: null,
      priority: 0,
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("submits update payload when editing an existing binding", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const binding = {
      refId: "bnd-1",
      triggerKey: "Leave.RequestSubmitted",
      leaveTypeRefId: "lt-1",
      branchRefId: null,
      workflowDefinitionId: "wf-leave-1",
      priority: 10,
    } as LeaveWorkflowBindingDto

    render(
      <LeaveWorkflowBindingModal
        open
        binding={binding}
        leaveTypes={[]}
        branchOptions={[]}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Save binding" }))
    expect(onUpdate).toHaveBeenCalledWith("bnd-1", {
      workflowDefinitionId: "wf-leave-1",
      triggerKey: "Leave.RequestSubmitted",
      leaveTypeRefId: "lt-1",
      branchRefId: null,
      priority: 10,
    })
  })
})
