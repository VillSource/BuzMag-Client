// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { HolidayEntryFormModal } from "./holiday-entry-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-master-data-options", () => ({
  useMasterDataEnumOptions: () => ({
    options: [
      { value: "PUBLIC", label: "Public" },
      { value: "SUBSTITUTE", label: "Substitute" },
    ],
  }),
}))
vi.mock("@/components/shared/date-picker", () => ({
  DatePicker: ({
    value,
    onChange,
    ariaLabel,
  }: {
    value: string
    onChange: (v: string) => void
    ariaLabel: string
  }) => <input aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} />,
}))
vi.mock("@/components/shared/labeled-select", () => ({
  LabeledSelect: ({
    value,
    onValueChange,
    ariaLabel,
  }: {
    value: string
    onValueChange: (v: string) => void
    ariaLabel: string
  }) => (
    <select aria-label={ariaLabel} value={value} onChange={(e) => onValueChange(e.target.value)}>
      <option value="PUBLIC">Public</option>
      <option value="SUBSTITUTE">Substitute</option>
    </select>
  ),
}))

afterEach(() => {
  cleanup()
})

describe("HolidayEntryFormModal", () => {
  it("validates required date/name and saves new holiday entry", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <HolidayEntryFormModal
        open
        entry={null}
        defaultDate="2026-04-13"
        defaultYear={2026}
        isPending={false}
        onOpenChange={vi.fn()}
        onSave={onSave}
      />
    )

    await user.type(screen.getByPlaceholderText("Songkran Festival"), "   ")
    await user.click(screen.getByRole("button", { name: "Save holiday" }))
    expect(onSave).not.toHaveBeenCalled()
    expect(screen.getByText("Holiday date and name are required.")).toBeInTheDocument()

    await user.clear(screen.getByPlaceholderText("Songkran Festival"))
    await user.type(screen.getByPlaceholderText("Songkran Festival"), "Songkran")
    await user.click(screen.getByRole("button", { name: "Save holiday" }))

    expect(onSave).toHaveBeenCalledWith({
      holidayDate: "2026-04-13",
      name: "Songkran",
      internationalName: null,
      holidayType: "PUBLIC",
      substituteForDate: null,
      isPaidByDefault: true,
    })
  })

  it("shows Substitute For Date field only when holidayType is SUBSTITUTE", async () => {
    const user = userEvent.setup()
    render(
      <HolidayEntryFormModal
        open
        entry={null}
        defaultDate="2026-04-15"
        defaultYear={2026}
        isPending={false}
        onOpenChange={vi.fn()}
        onSave={vi.fn()}
      />
    )

    expect(screen.queryByLabelText("Substitute For Date")).not.toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText("Holiday Type"), "SUBSTITUTE")
    expect(screen.getByLabelText("Substitute For Date")).toBeInTheDocument()
  })
})
