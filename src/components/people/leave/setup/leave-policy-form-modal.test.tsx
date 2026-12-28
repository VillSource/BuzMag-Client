// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeavePolicyDto } from "@/api/generated/types/LeavePolicyDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { LeavePolicyFormModal } from "@/components/people/leave/setup/leave-policy-form-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveTypeLookupOptions: () => ({
    selectOptions: [{ value: "lt-1", label: "Annual Leave" }],
  }),
  useAccrualTypeOptions: () => ({
    selectOptions: [{ value: "UPFRONT_YEARLY", label: "Upfront Yearly" }],
  }),
}))

vi.mock("@/components/shared/labeled-select", () => ({
  LabeledSelect: ({
    value,
    onValueChange,
    options,
    ariaLabel,
  }: {
    value: string | null
    onValueChange: (v: string | null) => void
    options: Array<{ value: string; label: string }>
    ariaLabel?: string
  }) => (
    <select
      aria-label={ariaLabel}
      value={value ?? ""}
      onChange={(e) => onValueChange(e.target.value || null)}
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

const leaveTypes = [{ refId: "lt-1", code: "AL", name: "Annual Leave" }] as LeaveTypeDto[]

describe("LeavePolicyFormModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("uppercases code and submits trimmed create payload", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <LeavePolicyFormModal
        open
        policy={null}
        leaveTypes={leaveTypes}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    await user.type(screen.getByPlaceholderText("TH-ANNUAL-STD"), "  th-std  ")
    await user.type(screen.getByPlaceholderText("Thailand Annual Policy"), "  Standard Policy  ")
    await user.click(screen.getByRole("button", { name: "Create policy" }))

    expect(onCreate).toHaveBeenCalledWith({
      leaveTypeRefId: "lt-1",
      code: "TH-STD",
      name: "Standard Policy",
      accrualType: "UPFRONT_YEARLY",
      maxCarryOverDays: 0,
      carryOverExpiryMonths: null,
      blockOnUnscheduledDay: true,
      entitlementRules: null,
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("disables code input and hides leave type select when editing an existing policy", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const policy = {
      refId: "pol-1",
      leaveTypeRefId: "lt-1",
      code: "TH-AL",
      name: "Existing Policy",
      accrualType: "UPFRONT_YEARLY",
      maxCarryOverDays: 5,
      carryOverExpiryMonths: 3,
      blockOnUnscheduledDay: false,
    } as LeavePolicyDto

    render(
      <LeavePolicyFormModal
        open
        policy={policy}
        leaveTypes={leaveTypes}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    expect(screen.queryByLabelText("Leave Type")).not.toBeInTheDocument()
    expect(screen.getByDisplayValue("TH-AL")).toBeDisabled()

    await user.click(screen.getByRole("button", { name: "Save policy" }))
    expect(onUpdate).toHaveBeenCalledWith("pol-1", {
      name: "Existing Policy",
      accrualType: "UPFRONT_YEARLY",
      maxCarryOverDays: 5,
      carryOverExpiryMonths: 3,
      blockOnUnscheduledDay: false,
    })
  })
})
