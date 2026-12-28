// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { HolidayCloneYearModal } from "./holiday-clone-year-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/shared/holiday-calendar-select", () => ({
  HolidayCalendarSelect: () => <button type="button">Target Calendar</button>,
}))

afterEach(() => {
  cleanup()
})

describe("HolidayCloneYearModal", () => {
  it("clones source year to target year with overwrite flag", async () => {
    const user = userEvent.setup()
    const onClone = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <HolidayCloneYearModal
        open
        sourceCalendarId="cal-1"
        sourceCalendarLabel="TH-STD — Thailand"
        sourceYear={2026}
        isPending={false}
        onOpenChange={onOpenChange}
        onClone={onClone}
      />
    )

    expect(screen.getByDisplayValue("2026")).toBeInTheDocument()
    expect(screen.getByDisplayValue("2027")).toBeInTheDocument()

    await user.click(screen.getByRole("switch"))
    await user.click(screen.getByRole("button", { name: "Clone holidays" }))

    expect(onClone).toHaveBeenCalledWith({
      sourceYear: 2026,
      targetHolidayCalendarRefId: "cal-1",
      targetYear: 2027,
      overwriteExisting: true,
    })
  })

  it("blocks submit when source or target year is below 2000", async () => {
    const user = userEvent.setup()
    const onClone = vi.fn()

    render(
      <HolidayCloneYearModal
        open
        sourceCalendarId="cal-1"
        sourceCalendarLabel="TH-STD — Thailand"
        sourceYear={1999}
        isPending={false}
        onOpenChange={vi.fn()}
        onClone={onClone}
      />
    )

    await user.click(screen.getByRole("button", { name: "Clone holidays" }))
    expect(onClone).not.toHaveBeenCalled()
  })
})
