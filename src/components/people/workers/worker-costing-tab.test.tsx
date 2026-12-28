// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkerCostingTab } from "@/components/people/workers/worker-costing-tab"

const mockCosting = vi.fn()
const mockRefetchAll = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgCostCenterOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-assignments-costing", () => ({
  usePeopleWorkerCostingQueries: () => mockCosting(),
  usePeopleCostAllocationMutations: () => ({
    isScheduling: false,
    isEndingSchedule: false,
    scheduleCostAllocation: vi.fn(),
    endCostSchedule: vi.fn(),
  }),
}))

describe("WorkerCostingTab", () => {
  beforeEach(() => {
    mockCosting.mockReturnValue({
      isLoadingSchedules: false,
      isSchedulesError: false,
      refetchAll: mockRefetchAll,
      effective: undefined,
      schedules: [],
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders error state and triggers refetchAll", async () => {
    const user = userEvent.setup()
    mockCosting.mockReturnValue({
      isLoadingSchedules: false,
      isSchedulesError: true,
      refetchAll: mockRefetchAll,
      effective: undefined,
      schedules: [],
    })

    render(<WorkerCostingTab workRelationshipRefId="wr-1" legalEntityRefId="le-1" />)
    expect(screen.getByText("Could not load cost allocations")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetchAll).toHaveBeenCalledTimes(1)
  })

  it("renders empty states and opens Schedule 100% split modal", async () => {
    const user = userEvent.setup()
    render(<WorkerCostingTab workRelationshipRefId="wr-1" legalEntityRefId="le-1" />)

    expect(screen.getByText(/No effective cost center resolved/i)).toBeInTheDocument()
    expect(
      screen.getByText("No custom cost center split schedules configured.")
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /schedule 100% split/i }))
    expect(screen.getByText("Schedule 100% cost center split")).toBeInTheDocument()
  })

  it("shows Close schedule button only for open-ended schedules", async () => {
    const user = userEvent.setup()
    mockCosting.mockReturnValue({
      isLoadingSchedules: false,
      isSchedulesError: false,
      refetchAll: mockRefetchAll,
      effective: {
        isFromCustomSchedule: true,
        allocations: [{ costCenterRefId: "cc-1", costCenterCode: "ENG", percentage: 100 }],
      },
      schedules: [
        {
          referenceId: "sch-open",
          effectiveFrom: "2026-01-01T00:00:00Z",
          effectiveTo: null,
          isEffectiveAtEvaluatedTime: true,
          lines: [{ costCenterRefId: "cc-1", costCenterCode: "ENG", percentage: 100 }],
        },
        {
          referenceId: "sch-closed",
          effectiveFrom: "2025-01-01T00:00:00Z",
          effectiveTo: "2025-12-31T00:00:00Z",
          isEffectiveAtEvaluatedTime: false,
          lines: [{ costCenterRefId: "cc-2", costCenterCode: "OPS", percentage: 100 }],
        },
      ],
    })

    render(<WorkerCostingTab workRelationshipRefId="wr-1" legalEntityRefId="le-1" />)
    expect(screen.getByText("Custom split schedule")).toBeInTheDocument()
    expect(screen.getAllByRole("button", { name: "Close schedule" })).toHaveLength(1)

    await user.click(screen.getByRole("button", { name: "Close schedule" }))
    expect(screen.getByText("Close cost allocation schedule")).toBeInTheDocument()
  })
})
