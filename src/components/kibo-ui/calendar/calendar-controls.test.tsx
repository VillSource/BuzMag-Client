// @vitest-environment jsdom
import * as React from "react"
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  CalendarProvider,
  type CalendarState,
  useCalendarMonth,
  useCalendarYear,
} from "@/components/kibo-ui/calendar/calendar-context"
import {
  CalendarDate,
  CalendarDatePagination,
  CalendarDatePicker,
  CalendarMonthPicker,
  CalendarYearPicker,
} from "@/components/kibo-ui/calendar/calendar-controls"

class MockResizeObserver {
  observe = vi.fn()
  unobserve = vi.fn()
  disconnect = vi.fn()
}

function CurrentDateReadout() {
  const [month] = useCalendarMonth()
  const [year] = useCalendarYear()
  return <span data-testid="date-readout">{`${year}-${month}`}</span>
}

function ControlledCalendarHarness() {
  const [month, setMonth] = React.useState<CalendarState["month"]>(5)
  const [year, setYear] = React.useState(2026)
  return (
    <CalendarProvider month={month} year={year} onMonthChange={setMonth} onYearChange={setYear}>
      <CalendarDate>
        <CalendarDatePicker>
          <CalendarMonthPicker />
          <CalendarYearPicker start={2020} end={2030} />
        </CalendarDatePicker>
        <CalendarDatePagination />
      </CalendarDate>
      <CurrentDateReadout />
    </CalendarProvider>
  )
}

beforeEach(() => {
  vi.stubGlobal("ResizeObserver", MockResizeObserver)
  HTMLElement.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
})

describe("calendar-controls", () => {
  it("wraps backwards from January to December of the previous year", async () => {
    const user = userEvent.setup()
    const onMonthChange = vi.fn()
    const onYearChange = vi.fn()

    render(
      <CalendarProvider
        month={0}
        year={2026}
        onMonthChange={onMonthChange}
        onYearChange={onYearChange}
      >
        <CalendarDatePagination />
      </CalendarProvider>
    )

    await user.click(screen.getByRole("button", { name: "Previous month" }))

    expect(onMonthChange).toHaveBeenCalledWith(11)
    expect(onYearChange).toHaveBeenCalledWith(2025)
  })

  it("wraps forwards from December to January of the next year", async () => {
    const user = userEvent.setup()
    const onMonthChange = vi.fn()
    const onYearChange = vi.fn()

    render(
      <CalendarProvider
        month={11}
        year={2026}
        onMonthChange={onMonthChange}
        onYearChange={onYearChange}
      >
        <CalendarDatePagination />
      </CalendarProvider>
    )

    await user.click(screen.getByRole("button", { name: "Next month" }))

    expect(onMonthChange).toHaveBeenCalledWith(0)
    expect(onYearChange).toHaveBeenCalledWith(2027)
  })

  it("steps between adjacent months without changing year", async () => {
    const user = userEvent.setup()

    render(<ControlledCalendarHarness />)

    expect(screen.getByTestId("date-readout")).toHaveTextContent("2026-5")

    await user.click(screen.getByRole("button", { name: "Next month" }))
    expect(screen.getByTestId("date-readout")).toHaveTextContent("2026-6")

    await user.click(screen.getByRole("button", { name: "Previous month" }))
    expect(screen.getByTestId("date-readout")).toHaveTextContent("2026-5")
  })

  it("opens month and year pickers and allows selecting a value", async () => {
    const user = userEvent.setup()
    const onMonthChange = vi.fn()
    const onYearChange = vi.fn()

    render(
      <CalendarProvider
        month={0}
        year={2025}
        onMonthChange={onMonthChange}
        onYearChange={onYearChange}
      >
        <CalendarMonthPicker />
        <CalendarYearPicker start={2024} end={2026} />
      </CalendarProvider>
    )

    await user.click(screen.getByRole("button", { name: "January" }))
    await user.click(screen.getByRole("option", { name: "March" }))
    expect(onMonthChange).toHaveBeenCalledWith(2)

    await user.click(screen.getByRole("button", { name: "2025" }))
    await user.click(screen.getByRole("option", { name: "2026" }))
    expect(onYearChange).toHaveBeenCalledWith(2026)
  })
})
