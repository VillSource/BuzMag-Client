// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LeavePoliciesTab } from "@/components/people/leave/setup/leave-policies-tab"

const mockQuery = vi.fn()
const mockRefetch = vi.fn()
const mockActivate = vi.fn()
const mockDeactivate = vi.fn()
const mockRemove = vi.fn().mockResolvedValue(undefined)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-debounced-value", () => ({
  useDebouncedValue: (v: string) => v,
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useAccrualTypeOptions: () => ({
    labelMap: new Map([["UPFRONT_YEARLY", "Upfront Yearly"]]),
    selectOptions: [],
  }),
  useLeaveTypeLookupOptions: () => ({ labelMap: { "lt-1": "Annual" }, selectOptions: [] }),
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (m: Map<string, string>, k: string) => m.get(k) ?? k,
}))

vi.mock("@/hooks/use-people-leave-setup", () => ({
  useLeavePoliciesQuery: (args: unknown) => mockQuery(args),
  useLeaveTypesQuery: () => ({ paged: { items: [] } }),
  useLeavePolicyMutations: () => ({
    isSaving: false,
    isSavingRules: false,
    isDeleting: false,
    create: vi.fn(),
    update: vi.fn(),
    activate: mockActivate,
    deactivate: mockDeactivate,
    remove: mockRemove,
    replaceRules: vi.fn(),
  }),
}))

describe("LeavePoliciesTab", () => {
  beforeEach(() => {
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: { items: [] },
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders error state and retries on button click", async () => {
    const user = userEvent.setup()
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
      paged: { items: [] },
    })

    render(<LeavePoliciesTab />)
    expect(screen.getByText("Could not load leave policies")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("renders empty state and opens New Policy modal", async () => {
    const user = userEvent.setup()
    render(<LeavePoliciesTab />)

    expect(screen.getByText("No leave policies yet")).toBeInTheDocument()
    await user.click(screen.getAllByRole("button", { name: /new policy/i })[0])
    expect(screen.getByText("New Leave Policy")).toBeInTheDocument()
  })

  it("renders policy rows and opens rules panel", async () => {
    const user = userEvent.setup()
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      paged: {
        items: [
          {
            refId: "pol-1",
            code: "TH-AL",
            name: "Thailand Annual",
            leaveTypeRefId: "lt-1",
            accrualType: "UPFRONT_YEARLY",
            maxCarryOverDays: 5,
            isActive: true,
            entitlementRules: [{ minTenureMonths: 0, maxTenureMonths: null, entitlementUnits: 10 }],
          },
        ],
      },
    })

    render(<LeavePoliciesTab />)
    expect(screen.getByText("Thailand Annual")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /rules \(1\)/i }))
    expect(screen.getByText("Tenure Entitlement Rules")).toBeInTheDocument()
  })
})
