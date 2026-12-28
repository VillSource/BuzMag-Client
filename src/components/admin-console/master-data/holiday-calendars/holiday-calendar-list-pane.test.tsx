// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import { HolidayCalendarListPane } from "./holiday-calendar-list-pane"

vi.mock("@/components/shared/master-data-flag", () => ({
  MasterDataFlag: ({ code }: { code: string }) => <span data-testid={`flag-${code}`} />,
}))
vi.mock("@/components/organization/shared/org-row-actions", () => ({
  OrgRowActions: () => <button type="button" aria-label="Row actions" />,
}))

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
  isSystemTemplate: true,
  isActive: true,
}

describe("HolidayCalendarListPane", () => {
  it("shows empty message when items are empty", () => {
    render(
      <HolidayCalendarListPane
        items={[]}
        selectedId={null}
        isLoading={false}
        onSelect={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText("No holiday calendars match your filters.")).toBeInTheDocument()
  })

  it("renders calendar rows with Template badge and selects on click", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    render(
      <HolidayCalendarListPane
        items={[cal]}
        selectedId="cal-1"
        isLoading={false}
        onSelect={onSelect}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByText("Template")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /TH-STD/i }))
    expect(onSelect).toHaveBeenCalledWith(cal)
  })
})
