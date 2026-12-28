// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { HolidayCalendarSummaryDto } from "@/api/generated/types/HolidayCalendarSummaryDto"
import { HolidayCalendarFormModal } from "./holiday-calendar-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/shared/master-data-select", () => ({
  MasterDataLookupSelect: ({
    value,
    onChange,
  }: {
    value: string | null
    onChange: (v: string | null) => void
  }) => (
    <button type="button" onClick={() => onChange("TH")}>
      {value ?? "Country"}
    </button>
  ),
}))

afterEach(() => {
  cleanup()
})

const existing: HolidayCalendarSummaryDto = {
  refId: "cal-1",
  code: "TH-STD",
  name: "Thailand Standard",
  internationalName: "Thailand Holidays",
  countryCode: "TH",
  description: "Official",
  isSystemTemplate: true,
  isActive: true,
}

describe("HolidayCalendarFormModal", () => {
  it("uppercases code on create and blocks whitespace-only fields", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <HolidayCalendarFormModal
        open
        calendar={null}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    await user.type(screen.getByPlaceholderText("TH-STD"), "th-2026")
    await user.type(screen.getByPlaceholderText("Thailand Standard Holidays"), "   ")
    await user.type(screen.getByPlaceholderText("Thailand Public & Bank Holidays"), "   ")
    await user.click(screen.getByRole("button", { name: "Create calendar" }))
    expect(onCreate).not.toHaveBeenCalled()
    expect(screen.getByText("Name and International Name are required.")).toBeInTheDocument()

    await user.clear(screen.getByPlaceholderText("Thailand Standard Holidays"))
    await user.type(screen.getByPlaceholderText("Thailand Standard Holidays"), "TH 2026")
    await user.clear(screen.getByPlaceholderText("Thailand Public & Bank Holidays"))
    await user.type(screen.getByPlaceholderText("Thailand Public & Bank Holidays"), "Thailand 2026")
    await user.click(screen.getByRole("button", { name: "Create calendar" }))

    expect(onCreate).toHaveBeenCalledWith(
      expect.objectContaining({
        code: "TH-2026",
        name: "TH 2026",
        internationalName: "Thailand 2026",
        countryCode: "TH",
      })
    )
  })

  it("disables code and calls onUpdate in edit mode", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)

    render(
      <HolidayCalendarFormModal
        open
        calendar={existing}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    expect(screen.getByDisplayValue("TH-STD")).toBeDisabled()
    await user.click(screen.getByRole("button", { name: "Save changes" }))
    expect(onUpdate).toHaveBeenCalledWith(
      "cal-1",
      expect.objectContaining({ name: "Thailand Standard", countryCode: "TH" })
    )
  })
})
