// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { WorkScheduleTemplateDto } from "@/api/generated/types/WorkScheduleTemplateDto"
import { SchedulePatternBuilder } from "@/components/people/time-attendance/schedule-pattern-builder"

vi.mock("@/hooks/use-time-attendance-options", () => ({
  useShiftLookupOptions: () => ({
    selectOptions: [{ value: "sh-1", label: "Day Shift" }],
  }),
}))

vi.mock("@/components/shared/labeled-select", () => ({
  LabeledSelect: ({
    value,
    onValueChange,
    ariaLabel,
  }: {
    value: string | null
    onValueChange: (v: string | null) => void
    ariaLabel?: string
  }) => (
    <select
      aria-label={ariaLabel}
      value={value ?? ""}
      onChange={(e) => onValueChange(e.target.value || null)}
    >
      <option value="">None</option>
      <option value="sh-1">Day Shift</option>
    </select>
  ),
}))

describe("SchedulePatternBuilder", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders informational message for ROSTER_ONLY templates", () => {
    render(
      <SchedulePatternBuilder
        template={
          {
            refId: "tpl-ro",
            scheduleMode: "ROSTER_ONLY",
            patternDays: [],
          } as WorkScheduleTemplateDto
        }
        shifts={[]}
        isSaving={false}
        onSave={vi.fn()}
      />
    )
    expect(screen.getByText(/Roster Only/i)).toBeInTheDocument()
    expect(screen.queryByRole("button", { name: /save pattern/i })).not.toBeInTheDocument()
  })

  it("blocks saving when a working day has no shift assigned", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn()

    render(
      <SchedulePatternBuilder
        template={
          {
            refId: "tpl-fw",
            scheduleMode: "FIXED_WEEKLY",
            patternDays: [],
          } as WorkScheduleTemplateDto
        }
        shifts={[]}
        isSaving={false}
        onSave={onSave}
      />
    )

    await user.click(screen.getByRole("button", { name: /save pattern/i }))
    expect(
      screen.getByText(/Please assign a shift for Monday or mark it as Day off/i)
    ).toBeInTheDocument()
    expect(onSave).not.toHaveBeenCalled()
  })

  it("saves valid ROTATING_CYCLE pattern days", async () => {
    const user = userEvent.setup()
    const onSave = vi.fn().mockResolvedValue(undefined)

    render(
      <SchedulePatternBuilder
        template={
          {
            refId: "tpl-rc",
            scheduleMode: "ROTATING_CYCLE",
            cycleLengthDays: 2,
            patternDays: [
              { dayIndex: 1, isWeeklyOff: false, shiftDefinitionRefId: "sh-1" },
              { dayIndex: 2, isWeeklyOff: true, shiftDefinitionRefId: null },
            ],
          } as WorkScheduleTemplateDto
        }
        shifts={[]}
        isSaving={false}
        onSave={onSave}
      />
    )

    await user.click(screen.getByRole("button", { name: /save pattern/i }))
    expect(onSave).toHaveBeenCalledWith([
      { dayIndex: 1, isWeeklyOff: false, shiftDefinitionRefId: "sh-1" },
      { dayIndex: 2, isWeeklyOff: true, shiftDefinitionRefId: null },
    ])
  })
})
