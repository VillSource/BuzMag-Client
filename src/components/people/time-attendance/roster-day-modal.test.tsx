// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import { RosterDayModal } from "@/components/people/time-attendance/roster-day-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (_m: unknown, k: string) => k,
  useEffectiveDayTypeOptions: () => ({ labelMap: {} }),
  useScheduleResolutionSourceOptions: () => ({ labelMap: {} }),
  useRosterEntryTypeOptions: () => ({
    selectOptions: [
      { value: "WORKING_SHIFT", label: "Working Shift" },
      { value: "DAY_OFF", label: "Day Off" },
    ],
  }),
  useShiftLookupOptions: () => ({
    selectOptions: [{ value: "sh-1", label: "Morning Shift" }],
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

describe("RosterDayModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows validation error when WORKING_SHIFT has no shift selected", async () => {
    const user = userEvent.setup()
    const onUpsert = vi.fn()

    render(
      <RosterDayModal
        open
        employeeId="emp-1"
        workDate="2026-06-15"
        shifts={[]}
        isPending={false}
        onOpenChange={vi.fn()}
        onUpsert={onUpsert}
        onPublish={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Save override" }))
    expect(
      screen.getByText("Please select a shift definition for a working day.")
    ).toBeInTheDocument()
    expect(onUpsert).not.toHaveBeenCalled()
  })

  it("hides Publish button for PUBLISHED entry and supports Remove", async () => {
    const user = userEvent.setup()
    const onDelete = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <RosterDayModal
        open
        employeeId="emp-1"
        workDate="2026-06-15"
        rosterEntry={
          {
            refId: "ro-1",
            entryType: "DAY_OFF",
            shiftDefinitionRefId: null,
            status: "PUBLISHED",
            note: "Approved rest day",
          } as ShiftRosterEntryDto
        }
        shifts={[]}
        isPending={false}
        onOpenChange={onOpenChange}
        onUpsert={vi.fn()}
        onPublish={vi.fn()}
        onDelete={onDelete}
      />
    )

    expect(screen.queryByRole("button", { name: /publish/i })).not.toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /remove/i }))
    expect(onDelete).toHaveBeenCalledWith("ro-1")
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("shows Publish button for DRAFT entry and triggers onPublish", async () => {
    const user = userEvent.setup()
    const onPublish = vi.fn().mockResolvedValue(undefined)

    render(
      <RosterDayModal
        open
        employeeId="emp-1"
        workDate="2026-06-15"
        rosterEntry={
          {
            refId: "ro-2",
            entryType: "DAY_OFF",
            shiftDefinitionRefId: null,
            status: "DRAFT",
            note: null,
          } as ShiftRosterEntryDto
        }
        shifts={[]}
        isPending={false}
        onOpenChange={vi.fn()}
        onUpsert={vi.fn()}
        onPublish={onPublish}
        onDelete={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: /publish/i }))
    expect(onPublish).toHaveBeenCalledWith("ro-2")
  })
})
