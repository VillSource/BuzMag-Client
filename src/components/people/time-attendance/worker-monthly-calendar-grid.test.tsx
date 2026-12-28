// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkerMonthlyCalendarGrid } from "@/components/people/time-attendance/worker-monthly-calendar-grid"

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (_m: unknown, k: string) => k,
  useRosterStatusOptions: () => ({ labelMap: { PUBLISHED: "Published" } }),
}))

vi.mock("@/components/kibo-ui/calendar", () => ({
  CalendarProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="calendar-provider">{children}</div>
  ),
  CalendarDate: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CalendarDatePicker: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  CalendarMonthPicker: () => <div />,
  CalendarYearPicker: () => <div />,
  CalendarDatePagination: () => <div />,
  CalendarHeader: () => <div />,
  CalendarItem: () => <div />,
  CalendarBody: ({ onSelectDate }: { onSelectDate: (d: Date) => void }) => (
    <button type="button" onClick={() => onSelectDate(new Date(2026, 5, 15))}>
      Select Jun 15
    </button>
  ),
}))

describe("WorkerMonthlyCalendarGrid", () => {
  afterEach(() => {
    cleanup()
  })

  it("triggers onJumpToday and onSelectDay with ISO date", async () => {
    const user = userEvent.setup()
    const onJumpToday = vi.fn()
    const onSelectDay = vi.fn()

    render(
      <WorkerMonthlyCalendarGrid
        year={2026}
        monthIndex={5}
        onYearChange={vi.fn()}
        onMonthChange={vi.fn()}
        onJumpToday={onJumpToday}
        resolvedDays={[]}
        rosterEntries={[]}
        shiftsById={new Map()}
        onSelectDay={onSelectDay}
      />
    )

    await user.click(screen.getByRole("button", { name: "Today" }))
    expect(onJumpToday).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Select Jun 15" }))
    expect(onSelectDay).toHaveBeenCalledWith("2026-06-15", undefined, undefined)
  })
})
