// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  LeaveRequestComposerFields,
  type ComposerFormState,
} from "@/components/people/leave/requests/leave-request-composer-body"

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveTypeLookupOptions: () => ({
    options: [
      { value: "lt-full", label: "Annual", metadata: { allowHalfDay: false, allowHours: false } },
      {
        value: "lt-hrs",
        label: "Short Leave",
        metadata: { allowHalfDay: false, allowHours: true },
      },
    ],
    selectOptions: [
      { value: "lt-full", label: "Annual" },
      { value: "lt-hrs", label: "Short Leave" },
    ],
  }),
  useLeaveDayPortionOptions: () => ({
    options: [
      { value: "FULL_DAY", label: "Full Day" },
      { value: "HOURS", label: "Hours" },
    ],
  }),
  useLeaveUnitTypeOptions: () => ({ labelMap: new Map() }),
  readLeaveTypeMetadata: (opt?: { metadata?: Record<string, boolean> }) => opt?.metadata ?? null,
  filterLeaveDayPortionsByMeta: (
    options: Array<{ value: string; label: string }>,
    meta: Record<string, boolean> | null
  ) => (meta?.allowHours ? options : options.filter((o) => o.value === "FULL_DAY")),
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  toLabeledOptions: (opts: Array<{ value: string; label: string }>) => opts,
  getOptionLabel: (_m: unknown, k: string) => k,
  useEffectiveDayTypeOptions: () => ({ labelMap: new Map() }),
}))

vi.mock("@/components/shared/option-select", () => ({
  OptionSelect: ({ disabled }: { disabled?: boolean }) => (
    <select aria-label="Worker" disabled={disabled}>
      <option value="emp-1">Alice</option>
    </select>
  ),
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

vi.mock("@/components/shared/date-range-picker", () => ({
  DateRangePicker: () => <div data-testid="date-range-picker" />,
}))

vi.mock("@/components/people/leave/requests/leave-attachment-uploader", () => ({
  LeaveAttachmentUploader: () => <div data-testid="attachment-uploader" />,
}))

const baseForm: ComposerFormState = {
  employeeId: "emp-1",
  leaveTypeId: "lt-hrs",
  startDate: "2026-06-01",
  endDate: "2026-06-01",
  portion: "HOURS",
  hoursPerDay: "4",
  reason: "",
  attachmentRefs: [],
}

describe("LeaveRequestComposerFields", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("shows Hours Per Day field only when portion is HOURS and disables worker when editing", () => {
    const { rerender } = render(
      <LeaveRequestComposerFields
        isEdit
        form={baseForm}
        workerOptions={[]}
        selectedLeaveType={null}
        preview={null}
        previewLoading={false}
        previewError={null}
        onPatch={vi.fn()}
      />
    )

    expect(screen.getByLabelText("Worker")).toBeDisabled()
    expect(screen.getByRole("spinbutton")).toHaveValue(4)

    rerender(
      <LeaveRequestComposerFields
        isEdit={false}
        form={{ ...baseForm, portion: "FULL_DAY" }}
        workerOptions={[]}
        selectedLeaveType={null}
        preview={null}
        previewLoading={false}
        previewError={null}
        onPatch={vi.fn()}
      />
    )
    expect(screen.getByLabelText("Worker")).toBeEnabled()
    expect(screen.queryByRole("spinbutton")).not.toBeInTheDocument()
  })

  it("resets portion to FULL_DAY when switching to a leave type that disallows HOURS", async () => {
    const user = userEvent.setup()
    const onPatch = vi.fn()

    render(
      <LeaveRequestComposerFields
        isEdit={false}
        form={baseForm}
        workerOptions={[]}
        selectedLeaveType={null}
        preview={null}
        previewLoading={false}
        previewError={null}
        onPatch={onPatch}
      />
    )

    await user.selectOptions(screen.getByLabelText("Leave Type"), "lt-full")
    expect(onPatch).toHaveBeenCalledWith({
      leaveTypeId: "lt-full",
      portion: "FULL_DAY",
    })
  })
})
