// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LeaveBalancesWorkspace } from "@/components/people/leave/balances/leave-balances-workspace"

const mockRefetch = vi.fn()
const mockBalancesQuery = vi.fn()
const mockWorkerOptions = vi.fn()
const mockUseIsMobile = vi.fn<() => boolean>()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "all",
    setActiveLegalEntityRefId: vi.fn(),
  }),
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleWorkerOptions: () => mockWorkerOptions(),
}))

vi.mock("@/hooks/use-people-leave-setup", () => ({
  useLeaveTypesQuery: () => ({
    paged: {
      items: [{ refId: "lt-1", code: "AL", name: "Annual Leave" }],
    },
  }),
}))

vi.mock("@/hooks/use-people-leave-balances", () => ({
  useEmployeeLeaveBalancesQuery: (empId: string | null, year: number) =>
    mockBalancesQuery(empId, year),
  useLeaveBalanceMutations: () => ({
    isAccruing: false,
    isAdjusting: false,
    accrueBalance: vi.fn(),
    adjustBalance: vi.fn(),
  }),
  useLeaveLedgerQuery: () => ({
    isLoading: false,
    paged: { items: [], totalPages: 1 },
  }),
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveTypeLookupOptions: () => ({
    selectOptions: [{ value: "lt-1", label: "Annual Leave" }],
  }),
  useLeaveLedgerTransactionTypeOptions: () => ({ labelMap: new Map() }),
}))

vi.mock("@/components/shared/option-select", () => ({
  OptionSelect: ({
    value,
    onChange,
    options,
  }: {
    value: string | null
    onChange: (v: string | null) => void
    options: Array<{ value: string; label: string }>
  }) => (
    <select
      aria-label="Worker"
      value={value ?? ""}
      onChange={(e) => onChange(e.target.value || null)}
    >
      <option value="">None</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.label}
        </option>
      ))}
    </select>
  ),
}))

describe("LeaveBalancesWorkspace", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
    mockWorkerOptions.mockReturnValue({ options: [] })
    mockBalancesQuery.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("prompts to select a worker when none is available", () => {
    render(<LeaveBalancesWorkspace />)
    expect(
      screen.getByText("Select a worker above to view their leave balances.")
    ).toBeInTheDocument()
  })

  it("renders error state and retries when balances query fails", async () => {
    const user = userEvent.setup()
    mockBalancesQuery.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Access denied"),
      refetch: mockRefetch,
    })

    render(<LeaveBalancesWorkspace initialEmployeeId="emp-1" initialYear={2026} />)
    expect(screen.getByText("Could not load leave balances")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("increments and decrements policy year via chevron buttons", async () => {
    const user = userEvent.setup()
    render(<LeaveBalancesWorkspace initialEmployeeId="emp-1" initialYear={2026} />)

    expect(screen.getByText("2026")).toBeInTheDocument()
    const buttons = screen.getAllByRole("button")
    // Previous year button is before "2026", next year button is after
    const yearLabel = screen.getByText("2026")
    const prevBtn = yearLabel.previousElementSibling as HTMLElement
    const nextBtn = yearLabel.nextElementSibling as HTMLElement

    await user.click(nextBtn)
    expect(screen.getByText("2027")).toBeInTheDocument()
    await user.click(prevBtn)
    expect(screen.getByText("2026")).toBeInTheDocument()
    expect(buttons.length).toBeGreaterThan(0)
  })

  it("opens Accrue modal when clicking Accrue Balance", async () => {
    const user = userEvent.setup()
    render(<LeaveBalancesWorkspace initialEmployeeId="emp-1" initialYear={2026} />)

    await user.click(screen.getByRole("button", { name: /accrue balance/i }))
    expect(screen.getByText("Accrue Leave Balance · 2026")).toBeInTheDocument()
  })
})
