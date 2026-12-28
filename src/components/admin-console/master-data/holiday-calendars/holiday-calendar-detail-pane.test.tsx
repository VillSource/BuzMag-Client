// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import type { HolidayEntryDto } from "@/api/generated/types/HolidayEntryDto"
import { HolidayCalendarDetailPane } from "./holiday-calendar-detail-pane"

vi.mock("@/hooks/use-master-data-options", () => ({
  useMasterDataEnumOptions: () => ({
    options: [{ value: "PUBLIC", label: "Public Holiday" }],
  }),
}))
vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))

afterEach(() => {
  cleanup()
})

const calendar: HolidayCalendarSummaryDto = {
  refId: "cal-1",
  code: "TH-STD",
  name: "Thailand Standard",
  internationalName: "Thailand Public Holidays",
  countryCode: "TH",
  description: null,
  isSystemTemplate: false,
  isActive: true,
}

const entry: HolidayEntryDto = {
  refId: "h-1",
  holidayDate: "2026-01-01",
  name: "New Year's Day",
  internationalName: "New Year",
  holidayType: "PUBLIC",
  substituteForDate: null,
  isPaidByDefault: true,
}

describe("HolidayCalendarDetailPane", () => {
  it("shows empty prompt when no calendar is selected", () => {
    render(
      <HolidayCalendarDetailPane
        calendar={null}
        year={2026}
        entries={[]}
        isLoadingEntries={false}
        onYearChange={vi.fn()}
        onEditCalendar={vi.fn()}
        onAddHoliday={vi.fn()}
        onEditHoliday={vi.fn()}
        onRemoveHoliday={vi.fn()}
        onOpenCloneYear={vi.fn()}
      />
    )
    expect(screen.getByText("Select a holiday calendar")).toBeInTheDocument()
  })

  it("renders entries in list mode, toggles Year Grid mode, and invokes actions", async () => {
    const user = userEvent.setup()
    const onOpenCloneYear = vi.fn()
    const onAddHoliday = vi.fn()
    render(
      <HolidayCalendarDetailPane
        calendar={calendar}
        year={2026}
        entries={[entry]}
        isLoadingEntries={false}
        onYearChange={vi.fn()}
        onEditCalendar={vi.fn()}
        onAddHoliday={onAddHoliday}
        onEditHoliday={vi.fn()}
        onRemoveHoliday={vi.fn()}
        onOpenCloneYear={onOpenCloneYear}
      />
    )

    expect(screen.getByText("1 holiday")).toBeInTheDocument()
    expect(screen.getByText("New Year's Day")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Clone Year" }))
    expect(onOpenCloneYear).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Add Holiday" }))
    expect(onAddHoliday).toHaveBeenCalledWith("2026-01-01")

    await user.click(screen.getByRole("button", { name: "Year Grid" }))
    expect(screen.getByText("January")).toBeInTheDocument()
  })

  it("shows empty state when calendar has 0 holidays", () => {
    render(
      <HolidayCalendarDetailPane
        calendar={calendar}
        year={2026}
        entries={[]}
        isLoadingEntries={false}
        onYearChange={vi.fn()}
        onEditCalendar={vi.fn()}
        onAddHoliday={vi.fn()}
        onEditHoliday={vi.fn()}
        onRemoveHoliday={vi.fn()}
        onOpenCloneYear={vi.fn()}
      />
    )
    expect(screen.getByText("0 holidays")).toBeInTheDocument()
    expect(screen.getByText(/No holidays configured for this year yet/i)).toBeInTheDocument()
  })
})
