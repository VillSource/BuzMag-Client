// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkerLeaveTab } from "@/components/people/workers/worker-leave-tab"

const mockNavigate = vi.fn()
const mockBalances = vi.fn()
const mockRequests = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-people-leave-setup", () => ({
  useLeaveTypesQuery: () => ({
    paged: { items: [{ refId: "lt-1", name: "Annual Leave" }] },
  }),
}))

vi.mock("@/hooks/use-people-leave-balances", () => ({
  useEmployeeLeaveBalancesQuery: () => mockBalances(),
}))

vi.mock("@/hooks/use-people-leave-requests", () => ({
  useLeaveRequestsListQuery: () => mockRequests(),
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveRequestStatusOptions: () => ({ labelMap: { APPROVED: "Approved" } }),
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (m: Record<string, string>, k: string) => m[k] ?? k,
}))

describe("WorkerLeaveTab", () => {
  beforeEach(() => {
    mockBalances.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
    })
    mockRequests.mockReturnValue({
      paged: { items: [] },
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

  it("renders empty states and navigates to Balances and Leave Requests pages", async () => {
    const user = userEvent.setup()
    render(<WorkerLeaveTab workRelationshipRefId="wr-1" />)

    expect(screen.getByText(/No leave balances initialized/i)).toBeInTheDocument()
    expect(screen.getByText("No leave requests recorded yet.")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /^Balances$/i }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/leave-balances",
      search: { employeeId: "wr-1", year: expect.any(Number) },
    })

    await user.click(screen.getByRole("button", { name: /^Leave Requests$/i }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/leave-requests",
      search: { employeeId: "wr-1", status: undefined },
    })
  })

  it("renders populated balances and error retry for requests", async () => {
    const user = userEvent.setup()
    mockBalances.mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
      data: [{ refId: "b-1", leaveTypeRefId: "lt-1", used: 2, pending: 1, available: 9 }],
    })
    mockRequests.mockReturnValue({
      isLoading: false,
      isError: true,
      error: new Error("Failed"),
      refetch: mockRefetch,
      paged: { items: [] },
    })

    render(<WorkerLeaveTab workRelationshipRefId="wr-1" />)
    expect(screen.getByText("Annual Leave")).toBeInTheDocument()
    expect(screen.getByText("Could not load leave requests")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })
})
