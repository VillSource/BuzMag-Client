// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkerScheduleCalendarView } from "@/components/people/time-attendance/worker-schedule-calendar-view"

const mockAssignments = vi.fn()
const mockResolved = vi.fn()
const mockRoster = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@/components/people/shared/people-primitives", () => ({
  PeopleLegalEntityFilter: () => <div data-testid="le-filter" />,
}))

vi.mock("@/components/shared/option-select", () => ({
  OptionSelect: () => <div data-testid="worker-select" />,
}))

vi.mock("@/hooks/use-master-data-holiday-calendars", () => ({
  useHolidayCalendarDetail: () => ({ data: undefined }),
}))

vi.mock("@/hooks/use-people-roster", () => ({
  useEmployeeScheduleAssignmentsQuery: () => mockAssignments(),
  useEmployeeResolvedScheduleQuery: () => mockResolved(),
  useEmployeeRosterRangeQuery: () => mockRoster(),
  useEmployeeHolidayCalendarIdQuery: () => ({ data: null }),
}))

vi.mock("@/components/people/time-attendance/worker-monthly-calendar-grid", () => ({
  WorkerMonthlyCalendarGrid: () => <div data-testid="monthly-grid" />,
}))

describe("WorkerScheduleCalendarView", () => {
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
    mockRoster.mockReturnValue({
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

  it("prompts to select a worker when employeeId is null", () => {
    render(
      <WorkerScheduleCalendarView
        employeeId={null}
        workerOptions={[]}
        shiftsById={new Map()}
        onEmployeeChange={vi.fn()}
        onAddAssignment={vi.fn()}
        onEditAssignment={vi.fn()}
        onDeleteAssignment={vi.fn()}
        onSelectDay={vi.fn()}
      />
    )
    expect(
      screen.getByText(
        "Select a worker above to view their resolved schedule, holidays, and roster overrides."
      )
    ).toBeInTheDocument()
  })

  it("renders schedule calendar, empty assignments message, and invokes onAddAssignment", async () => {
    const user = userEvent.setup()
    const onAddAssignment = vi.fn()

    render(
      <WorkerScheduleCalendarView
        employeeId="emp-1"
        workerOptions={[]}
        shiftsById={new Map()}
        onEmployeeChange={vi.fn()}
        onAddAssignment={onAddAssignment}
        onEditAssignment={vi.fn()}
        onDeleteAssignment={vi.fn()}
        onSelectDay={vi.fn()}
      />
    )

    expect(screen.getByTestId("monthly-grid")).toBeInTheDocument()
    expect(
      screen.getByText("No schedule template assigned to this worker yet.")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /assign schedule/i }))
    expect(onAddAssignment).toHaveBeenCalledTimes(1)
  })

  it("shows error state when resolved schedule query fails", async () => {
    const user = userEvent.setup()
    mockResolved.mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      error: new Error("Boom"),
      refetch: mockRefetch,
    })

    render(
      <WorkerScheduleCalendarView
        employeeId="emp-1"
        workerOptions={[]}
        shiftsById={new Map()}
        onEmployeeChange={vi.fn()}
        onAddAssignment={vi.fn()}
        onEditAssignment={vi.fn()}
        onDeleteAssignment={vi.fn()}
        onSelectDay={vi.fn()}
      />
    )
    expect(screen.getByText("Could not resolve employee schedule")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(2)
  })
})
