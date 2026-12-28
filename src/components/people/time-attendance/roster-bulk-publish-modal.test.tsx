// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { RosterBulkPublishModal } from "@/components/people/time-attendance/roster-bulk-publish-modal"

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/components/shared/option-select", () => ({
  OptionSelect: ({ value }: { value: string | null }) => (
    <div data-testid="worker-select">{value ?? "all"}</div>
  ),
}))

vi.mock("@/components/shared/date-range-picker", () => ({
  DateRangePicker: ({
    onChange,
  }: {
    onChange: (r: { fromDate: string; toDate: string }) => void
  }) => (
    <button
      type="button"
      onClick={() => onChange({ fromDate: "2026-06-20", toDate: "2026-06-10" })}
    >
      Set inverted range
    </button>
  ),
}))

describe("RosterBulkPublishModal", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("rejects inverted date range with inline error", async () => {
    const user = userEvent.setup()
    const onBulkPublish = vi.fn()

    render(
      <RosterBulkPublishModal
        open
        defaultFromDate="2026-06-01"
        defaultToDate="2026-06-30"
        workerOptions={[]}
        isPending={false}
        onOpenChange={vi.fn()}
        onBulkPublish={onBulkPublish}
      />
    )

    await user.click(screen.getByRole("button", { name: "Set inverted range" }))
    await user.click(screen.getByRole("button", { name: "Publish drafts" }))

    expect(screen.getByText("Please select a valid date range.")).toBeInTheDocument()
    expect(onBulkPublish).not.toHaveBeenCalled()
  })

  it("submits bulk publish payload and closes modal", async () => {
    const user = userEvent.setup()
    const onBulkPublish = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <RosterBulkPublishModal
        open
        defaultFromDate="2026-06-01"
        defaultToDate="2026-06-30"
        defaultEmployeeId="emp-7"
        workerOptions={[]}
        isPending={false}
        onOpenChange={onOpenChange}
        onBulkPublish={onBulkPublish}
      />
    )

    await user.click(screen.getByRole("button", { name: "Publish drafts" }))
    expect(onBulkPublish).toHaveBeenCalledWith({
      employeeRefId: "emp-7",
      fromDate: "2026-06-01",
      toDate: "2026-06-30",
    })
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
