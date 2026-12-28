// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { WorkforceTransactionSummaryDto } from "@/api/generated/types/WorkforceTransactionSummaryDto"
import { TransactionsTable } from "@/components/people/transactions/transactions-table"

const mockUseIsMobile = vi.fn<() => boolean>()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

function createItem(
  overrides?: Partial<WorkforceTransactionSummaryDto>
): WorkforceTransactionSummaryDto {
  return {
    referenceId: "tx-1",
    actionType: "Hire",
    lifecycleState: "Effective",
    summary: "Hired Alex Rivera",
    effectiveDateUtc: "2026-04-01T00:00:00Z",
    recordedOnUtc: "2026-03-20T09:00:00Z",
    sourceChannel: "Admin",
    reasonCode: "NEW_HIRE",
    ...overrides,
  } as WorkforceTransactionSummaryDto
}

describe("TransactionsTable", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders desktop table rows and triggers onInspect on row click", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()

    render(
      <TransactionsTable
        items={[
          createItem(),
          createItem({
            referenceId: "tx-2",
            summary: "Terminated Bob",
            reasonCode: null,
            lifecycleState: "Cancelled",
          }),
        ]}
        onInspect={onInspect}
      />
    )

    expect(screen.getByRole("table")).toBeInTheDocument()
    expect(screen.getByText("Reason: NEW_HIRE")).toBeInTheDocument()

    await user.click(screen.getByText("Hired Alex Rivera"))
    expect(onInspect).toHaveBeenCalledWith("tx-1")
  })

  it("renders mobile button list and triggers onInspect on tap", async () => {
    mockUseIsMobile.mockReturnValue(true)
    const user = userEvent.setup()
    const onInspect = vi.fn()

    render(<TransactionsTable items={[createItem()]} onInspect={onInspect} />)

    expect(screen.queryByRole("table")).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /Hired Alex Rivera/i }))
    expect(onInspect).toHaveBeenCalledWith("tx-1")
  })
})
