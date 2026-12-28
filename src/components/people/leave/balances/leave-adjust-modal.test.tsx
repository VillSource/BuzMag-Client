// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { LeaveAdjustModal } from "@/components/people/leave/balances/leave-adjust-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveTypeLookupOptions: () => ({
    selectOptions: [
      { value: "lt-1", label: "Annual Leave" },
      { value: "lt-2", label: "Sick Leave" },
    ],
  }),
}))

vi.mock("@/components/shared/labeled-select", () => ({
  LabeledSelect: ({
    value,
    onValueChange,
    ariaLabel,
  }: {
    value: string | null
    onValueChange: (value: string | null) => void
    ariaLabel?: string
  }) => (
    <select
      aria-label={ariaLabel}
      value={value ?? ""}
      onChange={(e) => onValueChange(e.target.value || null)}
    >
      <option value="">None</option>
      <option value="lt-1">Annual Leave</option>
      <option value="lt-2">Sick Leave</option>
    </select>
  ),
}))

const leaveTypes: LeaveTypeDto[] = [
  { refId: "lt-1", code: "AL", name: "Annual Leave" } as LeaveTypeDto,
]

describe("LeaveAdjustModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("rejects zero delta units with inline validation error", async () => {
    const user = userEvent.setup()
    const onAdjust = vi.fn()

    render(
      <LeaveAdjustModal
        open
        isPending={false}
        employeeId="emp-1"
        policyYear={2026}
        leaveTypes={leaveTypes}
        onOpenChange={vi.fn()}
        onAdjust={onAdjust}
      />
    )

    const deltaInput = screen.getByRole("spinbutton")
    await user.clear(deltaInput)
    await user.type(deltaInput, "0")
    await user.click(screen.getByRole("button", { name: "Apply adjustment" }))

    expect(screen.getByText("Delta units must be a non-zero number.")).toBeInTheDocument()
    expect(onAdjust).not.toHaveBeenCalled()
  })

  it("shows error when no leave type is selected", async () => {
    const user = userEvent.setup()
    const onAdjust = vi.fn()

    render(
      <LeaveAdjustModal
        open
        isPending={false}
        employeeId="emp-1"
        policyYear={2026}
        leaveTypes={[]}
        onOpenChange={vi.fn()}
        onAdjust={onAdjust}
      />
    )

    await user.click(screen.getByRole("button", { name: "Apply adjustment" }))
    expect(screen.getByText("Please select a leave type.")).toBeInTheDocument()
    expect(onAdjust).not.toHaveBeenCalled()
  })

  it("submits negative delta with trimmed null remark and closes modal", async () => {
    const user = userEvent.setup()
    const onAdjust = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <LeaveAdjustModal
        open
        isPending={false}
        employeeId="emp-1"
        policyYear={2026}
        defaultLeaveTypeId="lt-2"
        leaveTypes={leaveTypes}
        onOpenChange={onOpenChange}
        onAdjust={onAdjust}
      />
    )

    const deltaInput = screen.getByRole("spinbutton")
    await user.clear(deltaInput)
    await user.type(deltaInput, "-2.5")
    await user.type(screen.getByPlaceholderText("Reason for manual balance adjustment..."), "   ")
    await user.click(screen.getByRole("button", { name: "Apply adjustment" }))

    expect(onAdjust).toHaveBeenCalledWith({
      employeeRefId: "emp-1",
      leaveTypeRefId: "lt-2",
      policyYear: 2026,
      deltaUnits: -2.5,
      remark: null,
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("keeps modal open when onAdjust rejects and disables submit while pending", async () => {
    const user = userEvent.setup()
    const onAdjust = vi.fn().mockRejectedValue(new Error("boom"))
    const onOpenChange = vi.fn()

    const { rerender } = render(
      <LeaveAdjustModal
        open
        isPending={false}
        employeeId="emp-1"
        policyYear={2026}
        leaveTypes={leaveTypes}
        onOpenChange={onOpenChange}
        onAdjust={onAdjust}
      />
    )

    await user.click(screen.getByRole("button", { name: "Apply adjustment" }))
    expect(onAdjust).toHaveBeenCalledTimes(1)
    expect(onOpenChange).not.toHaveBeenCalledWith(false)

    rerender(
      <LeaveAdjustModal
        open
        isPending
        employeeId="emp-1"
        policyYear={2026}
        leaveTypes={leaveTypes}
        onOpenChange={onOpenChange}
        onAdjust={onAdjust}
      />
    )
    expect(screen.getByRole("button", { name: /apply adjustment/i })).toBeDisabled()
  })
})
