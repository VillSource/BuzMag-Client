// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  CalendarProvider,
  daysForLocale,
  monthsForLocale,
  useCalendarContext,
  useCalendarMonth,
  useCalendarYear,
} from "@/components/kibo-ui/calendar/calendar-context"

function CalendarConsumer() {
  const [month, setMonth] = useCalendarMonth()
  const [year, setYear] = useCalendarYear()
  const { locale, startDay } = useCalendarContext()

  return (
    <div>
      <span data-testid="cal-month">{month}</span>
      <span data-testid="cal-year">{year}</span>
      <span data-testid="cal-locale">{String(locale)}</span>
      <span data-testid="cal-start-day">{startDay}</span>
      <button type="button" onClick={() => setMonth(5)}>
        Set June
      </button>
      <button type="button" onClick={() => setYear(2030)}>
        Set 2030
      </button>
    </div>
  )
}

afterEach(() => {
  cleanup()
})

describe("calendar-context", () => {
  it("throws when useCalendarContext is called outside CalendarProvider", () => {
    const consoleError = vi.spyOn(console, "error").mockImplementation(() => {})

    expect(() => render(<CalendarConsumer />)).toThrow(
      "Calendar components must be used within CalendarProvider."
    )

    consoleError.mockRestore()
  })

  it("supports uncontrolled month and year updates", async () => {
    const user = userEvent.setup()

    render(
      <CalendarProvider locale="en-US" startDay={1}>
        <CalendarConsumer />
      </CalendarProvider>
    )

    expect(screen.getByTestId("cal-locale")).toHaveTextContent("en-US")
    expect(screen.getByTestId("cal-start-day")).toHaveTextContent("1")

    await user.click(screen.getByRole("button", { name: "Set June" }))
    await user.click(screen.getByRole("button", { name: "Set 2030" }))

    expect(screen.getByTestId("cal-month")).toHaveTextContent("5")
    expect(screen.getByTestId("cal-year")).toHaveTextContent("2030")
  })

  it("delegates updates to callbacks in controlled mode without mutating props", async () => {
    const user = userEvent.setup()
    const onMonthChange = vi.fn()
    const onYearChange = vi.fn()

    render(
      <CalendarProvider
        month={2}
        year={2025}
        onMonthChange={onMonthChange}
        onYearChange={onYearChange}
      >
        <CalendarConsumer />
      </CalendarProvider>
    )

    expect(screen.getByTestId("cal-month")).toHaveTextContent("2")
    expect(screen.getByTestId("cal-year")).toHaveTextContent("2025")

    await user.click(screen.getByRole("button", { name: "Set June" }))
    await user.click(screen.getByRole("button", { name: "Set 2030" }))

    expect(onMonthChange).toHaveBeenCalledWith(5)
    expect(onYearChange).toHaveBeenCalledWith(2030)
    expect(screen.getByTestId("cal-month")).toHaveTextContent("2")
    expect(screen.getByTestId("cal-year")).toHaveTextContent("2025")
  })

  it("returns 12 localized month names and 7 weekday names starting at startDay", () => {
    const months = monthsForLocale("en-US", "long")
    expect(months).toHaveLength(12)
    expect(months[0]).toBe("January")
    expect(months[11]).toBe("December")

    const sundayStart = daysForLocale("en-US", 0)
    expect(sundayStart).toHaveLength(7)
    expect(sundayStart[0]).toBe("Sun")
    expect(sundayStart[6]).toBe("Sat")

    const mondayStart = daysForLocale("en-US", 1)
    expect(mondayStart[0]).toBe("Mon")
    expect(mondayStart[6]).toBe("Sun")
  })
})
