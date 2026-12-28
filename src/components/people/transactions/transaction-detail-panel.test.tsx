// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { WorkforceTransactionDetailDto } from "@/api/generated/types/WorkforceTransactionDetailDto"
import { TransactionDetailPanel } from "@/components/people/transactions/transaction-detail-panel"

const mockNavigate = vi.fn()
const mockRefetch = vi.fn()
const mockCancelScheduled = vi.fn()
const mockDetailQuery = vi.fn()
const mockMutations = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-people-transactions", () => ({
  usePeopleTransactionDetailQuery: (id: string | null) => mockDetailQuery(id),
  usePeopleTransactionMutations: () => mockMutations(),
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

function createTx(
  overrides?: Partial<WorkforceTransactionDetailDto>
): WorkforceTransactionDetailDto {
  return {
    referenceId: "tx-1",
    personRefId: "per-1",
    workRelationshipRefId: "wr-1",
    actionType: "Transfer",
    lifecycleState: "Scheduled",
    summary: "Transfer to Engineering",
    effectiveDateUtc: "2026-06-01T00:00:00Z",
    recordedOnUtc: "2026-05-01T10:00:00Z",
    sourceChannel: "HRPortal",
    sourceDocumentRef: "DOC-123",
    reasonCode: "REORG",
    notes: "Moved to platform team",
    beforeSnapshotJson: JSON.stringify({ dept: "Sales" }),
    afterSnapshotJson: JSON.stringify({ dept: "Engineering" }),
    ...overrides,
  } as WorkforceTransactionDetailDto
}

describe("TransactionDetailPanel", () => {
  beforeEach(() => {
    mockCancelScheduled.mockResolvedValue(undefined)
    mockMutations.mockReturnValue({
      isCancelling: false,
      cancelScheduledTransaction: mockCancelScheduled,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders error state and retries on button click", async () => {
    const user = userEvent.setup()
    mockDetailQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
    })

    render(<TransactionDetailPanel transactionRefId="tx-1" onClose={vi.fn()} />)

    expect(screen.getByText("Could not load transaction")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("displays snapshots, details, and navigates to person and worker profiles", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    mockDetailQuery.mockReturnValue({
      data: createTx({ lifecycleState: "Effective" }),
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    })

    render(<TransactionDetailPanel transactionRefId="tx-1" onClose={onClose} />)

    expect(screen.getByText("Transfer to Engineering")).toBeInTheDocument()
    expect(screen.getByText("DOC-123")).toBeInTheDocument()
    expect(screen.getByText("REORG")).toBeInTheDocument()
    expect(screen.getByText(/"Sales"/)).toBeInTheDocument()
    expect(screen.getByText(/"Engineering"/)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /cancel scheduled/i })).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /person profile/i }))
    expect(onClose).toHaveBeenCalledTimes(1)
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/persons/$refId",
      params: { refId: "per-1" },
    })

    await user.click(screen.getByRole("button", { name: /work relationship/i }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/workers/$refId",
      params: { refId: "wr-1" },
    })
  })

  it("hides work relationship button when workRelationshipRefId is missing", () => {
    mockDetailQuery.mockReturnValue({
      data: createTx({ workRelationshipRefId: null }),
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    })

    render(<TransactionDetailPanel transactionRefId="tx-1" onClose={vi.fn()} />)
    expect(screen.queryByRole("button", { name: /work relationship/i })).not.toBeInTheDocument()
  })

  it("normalizes whitespace-only reason to null when cancelling a scheduled transaction", async () => {
    const user = userEvent.setup()
    mockDetailQuery.mockReturnValue({
      data: createTx({ lifecycleState: "Scheduled" }),
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    })

    render(<TransactionDetailPanel transactionRefId="tx-1" onClose={vi.fn()} />)

    await user.click(screen.getByRole("button", { name: /cancel scheduled/i }))
    await user.type(screen.getByLabelText("Cancellation reason"), "   ")
    await user.click(screen.getByRole("button", { name: "Cancel transaction" }))

    expect(mockCancelScheduled).toHaveBeenCalledTimes(1)
    expect(mockCancelScheduled).toHaveBeenCalledWith("tx-1", { reason: null })
  })

  it("prevents cancelling and disables modal buttons when isCancelling is true", async () => {
    const user = userEvent.setup()
    mockDetailQuery.mockReturnValue({
      data: createTx({ lifecycleState: "Scheduled" }),
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
    })

    const { rerender } = render(
      <TransactionDetailPanel transactionRefId="tx-1" onClose={vi.fn()} />
    )
    await user.click(screen.getByRole("button", { name: /cancel scheduled/i }))

    mockMutations.mockReturnValue({
      isCancelling: true,
      cancelScheduledTransaction: mockCancelScheduled,
    })
    rerender(<TransactionDetailPanel transactionRefId="tx-1" onClose={vi.fn()} />)

    expect(screen.getByRole("button", { name: "Keep scheduled" })).toBeDisabled()
    expect(screen.getByRole("button", { name: /cancel transaction/i })).toBeDisabled()
  })
})
