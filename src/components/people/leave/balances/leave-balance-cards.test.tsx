// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeaveBalanceDto } from "@/api/generated/types/LeaveBalanceDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { LeaveBalanceCards } from "@/components/people/leave/balances/leave-balance-cards"

function createBalance(overrides?: Partial<LeaveBalanceDto>): LeaveBalanceDto {
  return {
    refId: "bal-1",
    employeeRefId: "emp-1",
    leaveTypeRefId: "lt-1",
    policyYear: 2026,
    entitled: 20,
    carriedOver: 0,
    used: 5,
    pending: 2,
    expired: 0,
    available: 13,
    ...overrides,
  } as LeaveBalanceDto
}

describe("LeaveBalanceCards", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders empty state when balances array is empty", () => {
    render(
      <LeaveBalanceCards
        balances={[]}
        leaveTypesById={new Map()}
        onOpenLedger={vi.fn()}
        onAccrue={vi.fn()}
        onAdjust={vi.fn()}
      />
    )
    expect(screen.getByText(/No leave balances initialized/i)).toBeInTheDocument()
  })

  it("renders balance card with badges and invokes Ledger/Accrue/Adjust handlers", async () => {
    const user = userEvent.setup()
    const onOpenLedger = vi.fn()
    const onAccrue = vi.fn()
    const onAdjust = vi.fn()
    const bal = createBalance({ carriedOver: 3, expired: 1 })
    const map = new Map<string, LeaveTypeDto>([
      ["lt-1", { refId: "lt-1", code: "AL", name: "Annual Leave" } as LeaveTypeDto],
    ])

    render(
      <LeaveBalanceCards
        balances={[bal]}
        leaveTypesById={map}
        onOpenLedger={onOpenLedger}
        onAccrue={onAccrue}
        onAdjust={onAdjust}
      />
    )

    expect(screen.getByText("AL")).toBeInTheDocument()
    expect(screen.getByText("Annual Leave")).toBeInTheDocument()
    expect(screen.getByText("Carry-over: 3")).toBeInTheDocument()
    expect(screen.getByText("Expired: 1")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /ledger/i }))
    expect(onOpenLedger).toHaveBeenCalledWith(bal)

    await user.click(screen.getByRole("button", { name: /accrue/i }))
    expect(onAccrue).toHaveBeenCalledWith("lt-1")

    await user.click(screen.getByRole("button", { name: /adjust/i }))
    expect(onAdjust).toHaveBeenCalledWith("lt-1")
  })

  it("handles zero entitled balance and missing leave type metadata gracefully", () => {
    render(
      <LeaveBalanceCards
        balances={[
          createBalance({
            leaveTypeRefId: "lt-unknown",
            entitled: 0,
            carriedOver: 0,
            used: 0,
            pending: 0,
            available: 0,
          }),
        ]}
        leaveTypesById={new Map()}
        onOpenLedger={vi.fn()}
        onAccrue={vi.fn()}
        onAdjust={vi.fn()}
      />
    )

    expect(screen.getByText("LEAVE")).toBeInTheDocument()
    expect(screen.getByText("lt-unknown")).toBeInTheDocument()
    expect(screen.queryByText(/Carry-over:/i)).not.toBeInTheDocument()
    expect(screen.queryByText(/Expired:/i)).not.toBeInTheDocument()
  })
})
