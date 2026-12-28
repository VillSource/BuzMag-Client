// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { addDays, endOfMonth, endOfWeek, format, startOfMonth, startOfWeek } from "date-fns"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { DateRangePicker } from "./date-range-picker"

const mockUseIsMobile = vi.fn<() => boolean>()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

afterEach(() => {
  cleanup()
  vi.clearAllMocks()
})

beforeEach(() => {
  mockUseIsMobile.mockReturnValue(false)
})

function iso(date: Date) {
  return format(date, "yyyy-MM-dd")
}

describe("DateRangePicker", () => {
  it("renders placeholder and hides clear button when dates are empty or invalid", () => {
    const { rerender } = render(
      <DateRangePicker fromDate="" toDate="" onChange={vi.fn()} placeholder="Select range" />
    )
    expect(screen.getByRole("button", { name: "Select range" })).toHaveTextContent("Select range")
    expect(screen.queryByRole("button", { name: "Clear date range" })).not.toBeInTheDocument()

    rerender(
      <DateRangePicker
        fromDate="invalid"
        toDate="2026-05-10"
        onChange={vi.fn()}
        ariaLabel="Range"
      />
    )
    expect(screen.getByRole("button", { name: "Range" })).toHaveTextContent("Pick a date range")

    rerender(<DateRangePicker fromDate="   " toDate="   " onChange={vi.fn()} ariaLabel="Range" />)
    expect(screen.getByRole("button", { name: "Range" })).toHaveTextContent("Pick a date range")
  })

  it("formats single-day, missing-toDate, and multi-day ranges properly", () => {
    const { rerender } = render(
      <DateRangePicker
        fromDate="2026-05-10"
        toDate="2026-05-10"
        onChange={vi.fn()}
        ariaLabel="Range"
      />
    )
    expect(screen.getByRole("button", { name: "Range" })).toHaveTextContent("May 10, 2026")

    rerender(
      <DateRangePicker fromDate="2026-05-10" toDate="" onChange={vi.fn()} ariaLabel="Range" />
    )
    expect(screen.getByRole("button", { name: "Range" })).toHaveTextContent("May 10, 2026")

    rerender(
      <DateRangePicker
        fromDate="2026-05-10"
        toDate="2026-05-15"
        onChange={vi.fn()}
        ariaLabel="Range"
      />
    )
    expect(screen.getByRole("button", { name: "Range" })).toHaveTextContent(
      "May 10, 2026 – May 15, 2026"
    )
  })

  it("clears the range when clear button is clicked", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <DateRangePicker
        fromDate="2026-05-10"
        toDate="2026-05-15"
        onChange={onChange}
        ariaLabel="Range"
      />
    )

    await user.click(screen.getByRole("button", { name: "Clear date range" }))
    expect(onChange).toHaveBeenCalledWith({ fromDate: "", toDate: "" })
  })

  it("hides clear button when clearable is false or disabled is true", () => {
    const { rerender } = render(
      <DateRangePicker
        fromDate="2026-05-10"
        toDate="2026-05-15"
        onChange={vi.fn()}
        clearable={false}
        ariaLabel="Range"
      />
    )
    expect(screen.queryByRole("button", { name: "Clear date range" })).not.toBeInTheDocument()

    rerender(
      <DateRangePicker
        fromDate="2026-05-10"
        toDate="2026-05-15"
        onChange={vi.fn()}
        disabled
        ariaLabel="Range"
      />
    )
    expect(screen.getByRole("button", { name: "Range" })).toBeDisabled()
    expect(screen.queryByRole("button", { name: "Clear date range" })).not.toBeInTheDocument()
  })

  it("applies preset ranges on desktop", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    const today = new Date()
    render(<DateRangePicker fromDate="" toDate="" onChange={onChange} ariaLabel="Range" />)

    await user.click(screen.getByRole("button", { name: "Range" }))
    await user.click(await screen.findByRole("button", { name: "Today" }))
    expect(onChange).toHaveBeenLastCalledWith({ fromDate: iso(today), toDate: iso(today) })

    await user.click(screen.getByRole("button", { name: "Tomorrow" }))
    const tomorrow = addDays(today, 1)
    expect(onChange).toHaveBeenLastCalledWith({ fromDate: iso(tomorrow), toDate: iso(tomorrow) })

    await user.click(screen.getByRole("button", { name: "This Week" }))
    expect(onChange).toHaveBeenLastCalledWith({
      fromDate: iso(startOfWeek(today, { weekStartsOn: 1 })),
      toDate: iso(endOfWeek(today, { weekStartsOn: 1 })),
    })

    await user.click(screen.getByRole("button", { name: "Next 7 Days" }))
    expect(onChange).toHaveBeenLastCalledWith({
      fromDate: iso(today),
      toDate: iso(addDays(today, 6)),
    })

    await user.click(screen.getByRole("button", { name: "This Month" }))
    expect(onChange).toHaveBeenLastCalledWith({
      fromDate: iso(startOfMonth(today)),
      toDate: iso(endOfMonth(today)),
    })
  })

  it("hides presets when showPresets is false", async () => {
    const user = userEvent.setup()
    render(
      <DateRangePicker
        fromDate=""
        toDate=""
        onChange={vi.fn()}
        showPresets={false}
        ariaLabel="Range"
      />
    )

    await user.click(screen.getByRole("button", { name: "Range" }))
    expect(screen.queryByRole("button", { name: "This Week" })).not.toBeInTheDocument()
  })

  it("opens mobile drawer with title and applies preset", async () => {
    mockUseIsMobile.mockReturnValue(true)
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<DateRangePicker fromDate="" toDate="" onChange={onChange} ariaLabel="Trip dates" />)

    await user.click(screen.getByRole("button", { name: "Trip dates" }))
    expect(await screen.findByRole("heading", { name: "Trip dates" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Today" }))
    const todayIso = iso(new Date())
    expect(onChange).toHaveBeenCalledWith({ fromDate: todayIso, toDate: todayIso })
  })
})
