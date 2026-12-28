// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { WorkScheduleTemplateSummaryDto } from "@/api/generated/types/WorkScheduleTemplateSummaryDto"
import { EmployeeAssignmentModal } from "@/components/people/time-attendance/employee-assignment-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  useScheduleTemplateLookupOptions: () => ({
    options: [
      { value: "tpl-rot", label: "Rotating Shift", metadata: { scheduleMode: "ROTATING_CYCLE" } },
      { value: "tpl-fix", label: "Fixed Weekly", metadata: { scheduleMode: "FIXED_WEEKLY" } },
    ],
    selectOptions: [
      { value: "tpl-rot", label: "Rotating Shift" },
      { value: "tpl-fix", label: "Fixed Weekly" },
    ],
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
      <option value="">None</option>
      {options.map((o) => (
        <option key={o.value} value={o.value}>
          {o.label}
        </option>
      ))}
    </select>
  ),
}))

vi.mock("@/components/shared/date-picker", () => ({
  DatePicker: ({
    value,
    onChange,
    ariaLabel,
  }: {
    value: string
    onChange: (v: string) => void
    ariaLabel?: string
  }) => <input aria-label={ariaLabel} value={value} onChange={(e) => onChange(e.target.value)} />,
}))

vi.mock("@/components/shared/holiday-calendar-select", () => ({
  HolidayCalendarSelect: () => <div data-testid="holiday-select" />,
}))

describe("EmployeeAssignmentModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("requires cycle anchor date for ROTATING_CYCLE templates", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <EmployeeAssignmentModal
        open
        employeeId="emp-1"
        assignment={null}
        templates={[{ refId: "tpl-rot" } as WorkScheduleTemplateSummaryDto]}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Assign schedule" }))
    expect(
      screen.getByText("Cycle anchor date is required for rotating cycle templates.")
    ).toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("rejects effectiveTo earlier than effectiveFrom", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <EmployeeAssignmentModal
        open
        employeeId="emp-1"
        assignment={null}
        templates={[{ refId: "tpl-fix" } as WorkScheduleTemplateSummaryDto]}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    const fromInput = screen.getByLabelText("Effective From")
    const toInput = screen.getByLabelText("Effective To")
    await user.clear(fromInput)
    await user.type(fromInput, "2026-06-10")
    await user.type(toInput, "2026-06-01")
    await user.click(screen.getByRole("button", { name: "Assign schedule" }))

    expect(
      screen.getByText("Effective To date must be on or after Effective From date.")
    ).toBeInTheDocument()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("submits valid create assignment payload", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <EmployeeAssignmentModal
        open
        employeeId="emp-1"
        assignment={null}
        templates={[{ refId: "tpl-fix" } as WorkScheduleTemplateSummaryDto]}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    const fromInput = screen.getByLabelText("Effective From")
    await user.clear(fromInput)
    await user.type(fromInput, "2026-06-01")
    await user.click(screen.getByRole("button", { name: "Assign schedule" }))

    expect(onCreate).toHaveBeenCalledWith({
      employeeRefId: "emp-1",
      workScheduleTemplateRefId: "tpl-fix",
      effectiveFrom: "2026-06-01",
      effectiveTo: null,
      cycleAnchorDate: null,
      holidayCalendarOverrideRefId: null,
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
