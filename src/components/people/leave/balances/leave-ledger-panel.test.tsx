// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeaveBalanceDto } from "@/api/generated/types/LeaveBalanceDto"
import { LeaveLedgerPanel } from "@/components/people/leave/balances/leave-ledger-panel"

const mockLedgerQuery = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-people-leave-balances", () => ({
  useLeaveLedgerQuery: (balanceId: string, page: number) => mockLedgerQuery(balanceId, page),
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveLedgerTransactionTypeOptions: () => ({
    labelMap: new Map([
      ["Accrual", "Accrual"],
      ["Usage", "Usage"],
    ]),
  }),
}))

const balance = {
  refId: "bal-1",
  leaveTypeRefId: "lt-1",
  policyYear: 2026,
  available: 10,
} as LeaveBalanceDto

describe("LeaveLedgerPanel", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("does not render content when balance is null", () => {
    render(<LeaveLedgerPanel balance={null} leaveTypeName="Annual Leave" onOpenChange={vi.fn()} />)
    expect(screen.queryByText("Annual Leave Ledger")).not.toBeInTheDocument()
  })

  it("renders empty message when no ledger entries exist", () => {
    mockLedgerQuery.mockReturnValue({
      isLoading: false,
      paged: { items: [], totalPages: 1 },
    })

    render(
      <LeaveLedgerPanel balance={balance} leaveTypeName="Annual Leave" onOpenChange={vi.fn()} />
    )
    expect(screen.getByText("No ledger entries recorded for this balance yet.")).toBeInTheDocument()
  })

  it("formats signed ledger amounts, expiry dates, and paginates", async () => {
    const user = userEvent.setup()
    mockLedgerQuery.mockReturnValue({
      isLoading: false,
      paged: {
        totalPages: 2,
        items: [
          {
            refId: "e-1",
            transactionType: "Accrual",
            amount: 5,
            expiresAt: "2027-03-31T00:00:00Z",
            remark: "Annual grant",
            createdAt: "2026-01-01T00:00:00Z",
          },
          {
            refId: "e-2",
            transactionType: "Usage",
            amount: -2,
            expiresAt: null,
            remark: "Vacation",
            createdAt: "2026-02-01T00:00:00Z",
          },
        ],
      },
    })

    render(
      <LeaveLedgerPanel balance={balance} leaveTypeName="Annual Leave" onOpenChange={vi.fn()} />
    )

    expect(screen.getByText("+5")).toBeInTheDocument()
    expect(screen.getByText("-2")).toBeInTheDocument()
    expect(screen.getByText("Exp: 2027-03-31")).toBeInTheDocument()
    expect(screen.getByText("Page 1 of 2")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled()

    await user.click(screen.getByRole("button", { name: "Next" }))
    expect(mockLedgerQuery).toHaveBeenLastCalledWith("bal-1", 2)
    expect(screen.getByRole("button", { name: "Next" })).toBeDisabled()
  })
})
