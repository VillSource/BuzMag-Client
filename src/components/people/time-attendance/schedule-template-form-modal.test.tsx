// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { WorkScheduleTemplateSummaryDto } from "@/api/generated/types/WorkScheduleTemplateSummaryDto"
import { ScheduleTemplateFormModal } from "@/components/people/time-attendance/schedule-template-form-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  useScheduleModeOptions: () => ({
    selectOptions: [
      { value: "FIXED_WEEKLY", label: "Fixed Weekly" },
      { value: "ROTATING_CYCLE", label: "Rotating Cycle" },
    ],
  }),
  useHolidayBehaviorOptions: () => ({
    selectOptions: [{ value: "AUTO_OFF", label: "Auto Off" }],
  }),
}))

vi.mock("@/components/shared/labeled-select", () => ({
  LabeledSelect: ({
    value,
    onValueChange,
    options,
    ariaLabel,
  }: {
    value: string | null
    onValueChange: (v: string | null) => void
    options: Array<{ value: string; label: string }>
    ariaLabel?: string
  }) => (
    <select
      aria-label={ariaLabel}
      value={value ?? ""}
      onChange={(e) => onValueChange(e.target.value || null)}
    >
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}))

describe("ScheduleTemplateFormModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows cycle length field only for ROTATING_CYCLE and uppercases code on create", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <ScheduleTemplateFormModal
        open
        template={null}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument()
    await user.selectOptions(screen.getByLabelText("Schedule Mode"), "ROTATING_CYCLE")
    expect(screen.getByRole("spinbutton")).toHaveValue(14)

    await user.type(screen.getByPlaceholderText("OFFICE-5D"), " rot-14 ")
    await user.type(screen.getByPlaceholderText("Mon–Fri Standard Office"), "Rotating 14d")
    await user.click(screen.getByRole("button", { name: "Create template" }))

    expect(onCreate).toHaveBeenCalledWith({
      code: "ROT-14",
      name: "Rotating 14d",
      scheduleMode: "ROTATING_CYCLE",
      holidayBehavior: "AUTO_OFF",
      cycleLengthDays: 14,
      patternDays: null,
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("disables code input when editing existing template", () => {
    render(
      <ScheduleTemplateFormModal
        open
        template={
          {
            refId: "tpl-1",
            code: "OFFICE-5D",
            name: "Standard Office",
            scheduleMode: "FIXED_WEEKLY",
            holidayBehavior: "AUTO_OFF",
            cycleLengthDays: null,
          } as WorkScheduleTemplateSummaryDto
        }
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
      />
    )
    expect(screen.getByDisplayValue("OFFICE-5D")).toBeDisabled()
  })
})
