// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { LeaveAccrueModal } from "@/components/people/leave/balances/leave-balance-modals"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveTypeLookupOptions: () => ({
    selectOptions: [{ value: "lt-1", label: "Annual Leave" }],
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
    </select>
  ),
}))

vi.mock("@/components/shared/date-picker", () => ({
  DatePicker: ({
    value,
    onChange,
    ariaLabel,
  }: {
    value: string
    onChange: (value: string) => void
    ariaLabel?: string
  }) => <input aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} />,
}))

const leaveTypes: LeaveTypeDto[] = [
  { refId: "lt-1", code: "AL", name: "Annual Leave" } as LeaveTypeDto,
]

describe("LeaveAccrueModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows inline error when leave type is missing", async () => {
    const user = userEvent.setup()
    const onAccrue = vi.fn()

    render(
      <LeaveAccrueModal
        open
        isPending={false}
        employeeId="emp-1"
        policyYear={2026}
        leaveTypes={[]}
        onOpenChange={vi.fn()}
        onAccrue={onAccrue}
      />
    )

    await user.click(screen.getByRole("button", { name: "Accrue" }))
    expect(screen.getByText("Please select a leave type.")).toBeInTheDocument()
    expect(onAccrue).not.toHaveBeenCalled()
  })

  it("submits numeric values with optional carry-over expiry and trimmed remark", async () => {
    const user = userEvent.setup()
    const onAccrue = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <LeaveAccrueModal
        open
        isPending={false}
        employeeId="emp-1"
        policyYear={2026}
        leaveTypes={leaveTypes}
        onOpenChange={onOpenChange}
        onAccrue={onAccrue}
      />
    )

    const spinbuttons = screen.getAllByRole("spinbutton")
    await user.clear(spinbuttons[0])
    await user.type(spinbuttons[0], "12")
    await user.clear(spinbuttons[1])
    await user.type(spinbuttons[1], "2.5")
    await user.type(screen.getByLabelText("Carry-Over Expiry Date"), "2027-03-31")
    await user.type(screen.getByPlaceholderText("Annual frontload accrual..."), "  Frontload  ")
    await user.click(screen.getByRole("button", { name: "Accrue" }))

    expect(onAccrue).toHaveBeenCalledWith({
      employeeRefId: "emp-1",
      leaveTypeRefId: "lt-1",
      policyYear: 2026,
      units: 12,
      carryOverUnits: 2.5,
      carryOverExpiresAt: "2027-03-31",
      remark: "Frontload",
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("disables Accrue button while pending and keeps open on failure", async () => {
    const user = userEvent.setup()
    const onAccrue = vi.fn().mockRejectedValue(new Error("fail"))
    const onOpenChange = vi.fn()

    const { rerender } = render(
      <LeaveAccrueModal
        open
        isPending={false}
        employeeId="emp-1"
        policyYear={2026}
        leaveTypes={leaveTypes}
        onOpenChange={onOpenChange}
        onAccrue={onAccrue}
      />
    )

    await user.click(screen.getByRole("button", { name: "Accrue" }))
    expect(onOpenChange).not.toHaveBeenCalledWith(false)

    rerender(
      <LeaveAccrueModal
        open
        isPending
        employeeId="emp-1"
        policyYear={2026}
        leaveTypes={leaveTypes}
        onOpenChange={onOpenChange}
        onAccrue={onAccrue}
      />
    )
    expect(screen.getByRole("button", { name: /accrue/i })).toBeDisabled()
  })
})
