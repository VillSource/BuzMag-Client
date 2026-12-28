// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkerScheduleTab } from "@/components/people/workers/worker-schedule-tab"

const mockNavigate = vi.fn()
const mockAssignments = vi.fn()
const mockResolved = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-master-data-holiday-calendars", () => ({
  useHolidayCalendarDetail: () => ({ data: undefined }),
}))

vi.mock("@/hooks/use-people-roster", () => ({
  useEmployeeScheduleAssignmentsQuery: () => mockAssignments(),
  useEmployeeResolvedScheduleQuery: () => mockResolved(),
  useEmployeeHolidayCalendarIdQuery: () => ({ data: null }),
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (_m: unknown, k: string) => k,
  useEffectiveDayTypeOptions: () => ({ labelMap: {} }),
}))

describe("WorkerScheduleTab", () => {
  beforeEach(() => {
    mockAssignments.mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
    })
    mockResolved.mockReturnValue({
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

  it("renders empty states and navigates to Roster", async () => {
    const user = userEvent.setup()
    render(<WorkerScheduleTab workRelationshipRefId="wr-1" />)

    expect(screen.getByText("No work schedule assigned yet.")).toBeInTheDocument()
    expect(screen.getByText("No resolved schedule days for this month.")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /open roster/i }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/roster",
      search: { employeeId: "wr-1" },
    })
  })

  it("shows error retry when upcoming schedule fails", async () => {
    const user = userEvent.setup()
    mockResolved.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Failed"),
      refetch: mockRefetch,
    })

    render(<WorkerScheduleTab workRelationshipRefId="wr-1" />)
    expect(screen.getByText("Could not resolve upcoming schedule")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })
})
