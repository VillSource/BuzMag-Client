// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import { HolidayCalendarsOverlays } from "./holiday-calendars-overlays"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock(
  "@/components/admin-console/master-data/holiday-calendars/holiday-calendar-form-modal",
  () => ({
    HolidayCalendarFormModal: ({ open }: { open: boolean }) =>
      open ? <div data-testid="cal-modal" /> : null,
  })
)
vi.mock(
  "@/components/admin-console/master-data/holiday-calendars/holiday-entry-form-modal",
  () => ({
    HolidayEntryFormModal: ({ open }: { open: boolean }) =>
      open ? <div data-testid="entry-modal" /> : null,
  })
)
vi.mock(
  "@/components/admin-console/master-data/holiday-calendars/holiday-clone-year-modal",
  () => ({
    HolidayCloneYearModal: ({ open }: { open: boolean }) =>
      open ? <div data-testid="clone-modal" /> : null,
  })
)

afterEach(() => {
  cleanup()
})

const cal: HolidayCalendarSummaryDto = {
  refId: "cal-1",
  code: "TH-STD",
  name: "Thailand Standard",
  internationalName: "Thailand Holidays",
  countryCode: "TH",
  description: null,
  isSystemTemplate: false,
  isActive: true,
}

describe("HolidayCalendarsOverlays", () => {
  it("opens delete calendar dialog and calls remove.mutateAsync on confirm", async () => {
    const user = userEvent.setup()
    const removeAsync = vi.fn().mockResolvedValue(undefined)
    const onClearDeleteCal = vi.fn()

    const mutations = {
      create: { isPending: false, mutateAsync: vi.fn() },
      update: { isPending: false, mutateAsync: vi.fn() },
      activate: { isPending: false, mutateAsync: vi.fn() },
      deactivate: { isPending: false, mutateAsync: vi.fn() },
      remove: { isPending: false, mutateAsync: removeAsync },
      upsertEntry: { isPending: false, mutateAsync: vi.fn() },
      removeEntry: { isPending: false, mutateAsync: vi.fn() },
      cloneYear: { isPending: false, mutateAsync: vi.fn() },
    } as unknown as Parameters<typeof HolidayCalendarsOverlays>[0]["mutations"]

    render(
      <HolidayCalendarsOverlays
        selectedCalendar={cal}
        activeCalendarId="cal-1"
        year={2026}
        formOpen={false}
        editingCal={null}
        deleteCalTarget={cal}
        entryModalOpen={false}
        editingEntry={null}
        deleteEntryTarget={null}
        cloneOpen={false}
        mutations={mutations}
        onFormOpenChange={vi.fn()}
        onClearDeleteCal={onClearDeleteCal}
        onEntryModalOpenChange={vi.fn()}
        onClearDeleteEntry={vi.fn()}
        onCloneOpenChange={vi.fn()}
      />
    )

    expect(screen.getByText("Delete holiday calendar?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(removeAsync).toHaveBeenCalledWith({ path: { refId: "cal-1" } })
    expect(onClearDeleteCal).toHaveBeenCalledTimes(1)
  })
})
