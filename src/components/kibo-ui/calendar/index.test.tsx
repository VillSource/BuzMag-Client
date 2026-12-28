// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  CalendarBody,
  CalendarHeader,
  CalendarItem,
  CalendarProvider,
  type Feature,
} from "@/components/kibo-ui/calendar"

function makeFeature(id: string, name: string, day: number): Feature {
  return {
    id,
    name,
    startAt: new Date(2026, 3, day),
    endAt: new Date(2026, 3, day),
    status: { id: "s1", name: "Active", color: "#2563eb" },
  }
}

afterEach(() => {
  cleanup()
})

describe("kibo-ui calendar", () => {
  it("renders weekday headers honoring locale and startDay", () => {
    render(
      <CalendarProvider locale="en-US" startDay={1}>
        <CalendarHeader />
      </CalendarProvider>
    )

    expect(screen.getByText("Mon")).toBeInTheDocument()
    expect(screen.getByText("Sun")).toBeInTheDocument()
  })

  it("renders CalendarItem with feature name and status color", () => {
    const feature = makeFeature("f-1", "Release v2", 10)
    const { container } = render(<CalendarItem feature={feature} />)

    expect(screen.getByText("Release v2")).toBeInTheDocument()
    const dot = container.querySelector(".rounded-full")
    expect(dot).toHaveStyle({ backgroundColor: "#2563eb" })
  })

  it("renders up to 3 features per day and shows overflow count when more than 3", () => {
    const features = [
      makeFeature("f1", "Task 1", 15),
      makeFeature("f2", "Task 2", 15),
      makeFeature("f3", "Task 3", 15),
      makeFeature("f4", "Task 4", 15),
      makeFeature("f5", "Task 5", 15),
    ]

    render(
      <CalendarProvider month={3} year={2026}>
        <CalendarBody features={features}>
          {({ feature }) => <CalendarItem feature={feature} />}
        </CalendarBody>
      </CalendarProvider>
    )

    expect(screen.getByText("Task 1")).toBeInTheDocument()
    expect(screen.getByText("Task 2")).toBeInTheDocument()
    expect(screen.getByText("Task 3")).toBeInTheDocument()
    expect(screen.queryByText("Task 4")).not.toBeInTheDocument()
    expect(screen.getByText("+2 more")).toBeInTheDocument()
  })

  it("renders interactive day buttons and invokes onSelectDate with clicked date", async () => {
    const user = userEvent.setup()
    const onSelectDate = vi.fn()

    render(
      <CalendarProvider month={3} year={2026}>
        <CalendarBody
          features={[]}
          onSelectDate={onSelectDate}
          renderEmptyDay={() => <span className="sr-only">empty</span>}
          renderDayBadge={(date) => (date.getDate() === 10 ? <span>Badge10</span> : null)}
          getDayClassName={(date) => (date.getDate() === 10 ? "highlight-day" : undefined)}
        >
          {({ feature }) => <CalendarItem feature={feature} />}
        </CalendarBody>
      </CalendarProvider>
    )

    expect(screen.getByText("Badge10")).toBeInTheDocument()
    const day10Button = screen.getByRole("button", { name: /10.*Badge10/i })
    expect(day10Button).toHaveClass("highlight-day")

    await user.click(day10Button)
    expect(onSelectDate).toHaveBeenCalledTimes(1)
    const clickedDate = onSelectDate.mock.calls[0]?.[0] as Date
    expect(clickedDate.getFullYear()).toBe(2026)
    expect(clickedDate.getMonth()).toBe(3)
    expect(clickedDate.getDate()).toBe(10)
  })
})
