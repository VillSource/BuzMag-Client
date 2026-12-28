// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import { HolidayYearGrid } from "./holiday-year-grid"

afterEach(() => {
  cleanup()
})

const entry: HolidayEntryDto = {
  refId: "h-1",
  holidayDate: "2026-01-01",
  name: "New Year's Day",
  internationalName: "New Year",
  holidayType: "PUBLIC",
  substituteForDate: null,
  isPaidByDefault: true,
}

describe("HolidayYearGrid", () => {
  it("renders all 12 months and invokes onSelectDate with existing entry or bare iso date", async () => {
    const user = userEvent.setup()
    const onSelectDate = vi.fn()
    render(<HolidayYearGrid year={2026} entries={[entry]} onSelectDate={onSelectDate} />)

    expect(screen.getByText("January")).toBeInTheDocument()
    expect(screen.getByText("December")).toBeInTheDocument()

    const firstButtons = screen.getAllByRole("button", { name: "1" })
    await user.click(firstButtons[0])
    expect(onSelectDate).toHaveBeenCalledWith("2026-01-01", entry)

    const secondButtons = screen.getAllByRole("button", { name: "2" })
    await user.click(secondButtons[0])
    expect(onSelectDate).toHaveBeenCalledWith("2026-01-02", undefined)
  })
})
