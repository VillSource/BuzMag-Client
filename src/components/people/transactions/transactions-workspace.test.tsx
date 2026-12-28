// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { TransactionsWorkspace } from "@/components/people/transactions/transactions-workspace"

const mockNavigate = vi.fn()
const mockRefetch = vi.fn()
const mockTransactionsQuery = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "all",
    setActiveLegalEntityRefId: vi.fn(),
  }),
}))

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (v: string) => v,
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleWorkforceActionTypeOptions: () => ({
    options: [{ value: "Hire", label: "Hire", description: null, disable: false, metadata: {} }],
  }),
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-transactions", () => ({
  usePeopleTransactionsQuery: (args: unknown) => mockTransactionsQuery(args),
}))

vi.mock("@/components/people/transactions/transaction-detail-panel", () => ({
  TransactionDetailPanel: ({
    transactionRefId,
    onClose,
  }: {
    transactionRefId: string | null
    onClose: () => void
  }) =>
    transactionRefId ? (
      <div data-testid="detail-panel">
        <span>{transactionRefId}</span>
        <button type="button" onClick={onClose}>
          Close panel
        </button>
      </div>
    ) : null,
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

describe("TransactionsWorkspace", () => {
  beforeEach(() => {
    mockTransactionsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: {
        items: [],
        pageNumber: 1,
        totalPages: 1,
        totalCount: 0,
        hasPrevious: false,
        hasNext: false,
      },
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows empty state when no transactions exist and hides Clear button", () => {
    render(<TransactionsWorkspace />)
    expect(screen.getByText("No workforce transactions recorded")).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /clear/i })).not.toBeInTheDocument()
  })

  it("shows error state and triggers refetch on retry", async () => {
    const user = userEvent.setup()
    mockTransactionsQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
      paged: {
        items: [],
        pageNumber: 1,
        totalPages: 1,
        totalCount: 0,
        hasPrevious: false,
        hasNext: false,
      },
    })

    render(<TransactionsWorkspace />)
    expect(screen.getByText("Could not load workforce transactions")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("displays scoped filter badge and navigates to clear scoped ref", async () => {
    const user = userEvent.setup()
    render(<TransactionsWorkspace personRefId="per-123" />)

    expect(screen.getByText("Scoped filter active")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /clear/i }))

    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/transactions",
      replace: true,
    })
  })

  it("opens and closes TransactionDetailPanel when inspecting a row", async () => {
    const user = userEvent.setup()
    mockTransactionsQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: {
        items: [
          {
            referenceId: "tx-77",
            actionType: "Hire",
            lifecycleState: "Effective",
            summary: "Hired Dana",
            effectiveDateUtc: "2026-04-01T00:00:00Z",
            recordedOnUtc: "2026-03-20T09:00:00Z",
            sourceChannel: "HR",
            reasonCode: null,
          },
        ],
        pageNumber: 1,
        totalPages: 1,
        totalCount: 1,
        hasPrevious: false,
        hasNext: false,
      },
    })

    render(<TransactionsWorkspace />)
    await user.click(screen.getByText("Hired Dana"))
    expect(screen.getByTestId("detail-panel")).toHaveTextContent("tx-77")

    await user.click(screen.getByRole("button", { name: "Close panel" }))
    expect(screen.queryByTestId("detail-panel")).not.toBeInTheDocument()
  })
})
