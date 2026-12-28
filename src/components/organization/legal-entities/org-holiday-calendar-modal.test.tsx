// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { OrgHolidayCalendarModal } from "@/components/organization/legal-entities/org-holiday-calendar-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-holiday-calendars", () => ({
  useHolidayCalendarDetail: () => ({
    data: { refId: "cal-1", code: "TH-2026", name: "Thailand Holidays" },
  }),
}))
vi.mock("@/components/shared/holiday-calendar-select", () => ({
  HolidayCalendarSelect: ({
    value,
    onChange,
  }: {
    value: string | null
    onChange: (v: string | null) => void
  }) => (
    <button type="button" onClick={() => onChange(value ? null : "cal-2")}>
      {value ?? "None"}
    </button>
  ),
}))

describe("OrgHolidayCalendarModal", () => {
  afterEach(cleanup)

  it("saves updated calendar selection and closes modal", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <OrgHolidayCalendarModal
        open
        title="Holiday Calendar"
        description="Assign calendar"
        countryCode="TH"
        initialCalendarId="cal-1"
        isPending={false}
        onOpenChange={onOpenChange}
        onSave={onSave}
      />
    )

    await user.click(screen.getByRole("button", { name: "cal-1" }))
    await user.click(screen.getByRole("button", { name: "Save" }))

    await waitFor(() => {
      expect(onSave).toHaveBeenCalledWith(null)
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it("disables Cancel button while pending to prevent premature dismissal", () => {
    render(
      <OrgHolidayCalendarModal
        open
        title="Holiday Calendar"
        description="Assign calendar"
        initialCalendarId="cal-1"
        isPending
        onOpenChange={vi.fn()}
        onSave={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: /Save/i })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
  })
})
