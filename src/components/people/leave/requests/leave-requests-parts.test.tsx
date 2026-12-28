// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import {
  LeaveRequestsListBody,
  LeaveRequestsToolbar,
} from "@/components/people/leave/requests/leave-requests-parts"

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveDayPortionOptions: () => ({ labelMap: new Map([["FULL_DAY", "Full Day"]]) }),
  useLeaveUnitTypeOptions: () => ({ labelMap: new Map([["DAY", "days"]]) }),
}))

vi.mock("@/hooks/use-time-attendance-options", () => ({
  getOptionLabel: (map: Record<string, string> | Map<string, string>, k: string) =>
    map instanceof Map ? (map.get(k) ?? k) : (map[k] ?? k),
}))

vi.mock("@/components/people/shared/people-primitives", () => ({
  PeopleLegalEntityFilter: () => <div data-testid="le-filter" />,
}))

vi.mock("@/components/shared/option-select", () => ({
  OptionSelect: () => <div data-testid="worker-select" />,
}))

vi.mock("@/components/shared/labeled-select", () => ({
  LabeledSelect: () => <div data-testid="type-select" />,
}))

vi.mock("@/components/shared/date-range-picker", () => ({
  DateRangePicker: () => <div data-testid="date-range" />,
}))

describe("leave-requests-parts", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("switches status filter chips and renders mobile New Request button", async () => {
    const user = userEvent.setup()
    const onStatusChange = vi.fn()
    const onCreate = vi.fn()

    render(
      <LeaveRequestsToolbar
        isMobile
        statusFilter="ALL"
        employeeFilter={null}
        leaveTypeFilter={null}
        dateRange={{ fromDate: "", toDate: "" }}
        workerOptions={[]}
        leaveTypeOptions={[]}
        statusOptions={[{ value: "SUBMITTED", label: "Submitted" } as UnifiedOptionItemDto]}
        onStatusChange={onStatusChange}
        onEmployeeChange={vi.fn()}
        onLeaveTypeChange={vi.fn()}
        onDateRangeChange={vi.fn()}
        onCreate={onCreate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Submitted" }))
    expect(onStatusChange).toHaveBeenCalledWith("SUBMITTED")

    await user.click(screen.getByRole("button", { name: /new request/i }))
    expect(onCreate).toHaveBeenCalledTimes(1)
  })

  it("renders error, empty, and populated states in LeaveRequestsListBody", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onCreate = vi.fn()
    const onSelect = vi.fn()

    const { rerender } = render(
      <LeaveRequestsListBody
        items={[]}
        isLoading={false}
        isError
        error={new Error("Server error")}
        workerNameById={new Map()}
        leaveTypeNameById={new Map()}
        statusLabels={{}}
        onRetry={onRetry}
        onCreate={onCreate}
        onSelect={onSelect}
      />
    )
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(
      <LeaveRequestsListBody
        items={[]}
        isLoading={false}
        isError={false}
        error={null}
        workerNameById={new Map()}
        leaveTypeNameById={new Map()}
        statusLabels={{}}
        onRetry={onRetry}
        onCreate={onCreate}
        onSelect={onSelect}
      />
    )
    await user.click(screen.getByRole("button", { name: /new leave request/i }))
    expect(onCreate).toHaveBeenCalledTimes(1)

    rerender(
      <LeaveRequestsListBody
        items={[
          {
            refId: "lr-5",
            requestNo: "LR-005",
            employeeRefId: "emp-1",
            leaveTypeRefId: "lt-1",
            status: "APPROVED",
            startDate: "2026-06-01T00:00:00Z",
            endDate: "2026-06-02T00:00:00Z",
            portion: "FULL_DAY",
            totalUnits: 2,
            unitType: "DAY",
          } as LeaveRequestDto,
        ]}
        isLoading={false}
        isError={false}
        error={null}
        workerNameById={new Map([["emp-1", "Samira Patel"]])}
        leaveTypeNameById={new Map([["lt-1", "Annual Leave"]])}
        statusLabels={{ APPROVED: "Approved" }}
        onRetry={onRetry}
        onCreate={onCreate}
        onSelect={onSelect}
      />
    )

    await user.click(screen.getByRole("button", { name: /LR-005/i }))
    expect(onSelect).toHaveBeenCalledWith("lr-5")
  })
})
