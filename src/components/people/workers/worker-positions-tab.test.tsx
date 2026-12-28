// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkerPositionsTab } from "@/components/people/workers/worker-positions-tab"

const mockNavigate = vi.fn()
const mockQuery = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgPositionLookupOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleAssignmentTypeOptions: () => ({ options: [] }),
  usePeopleTaxBranchOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-assignments-costing", () => ({
  usePeopleWorkerPositionsQuery: () => mockQuery(),
  usePeoplePositionAssignmentMutations: () => ({
    isAssigning: false,
    isTransferring: false,
    isUpdatingAssignment: false,
    isEndingAssignment: false,
    assignPosition: vi.fn(),
    transferPrimary: vi.fn(),
    updateAssignment: vi.fn(),
    endAssignment: vi.fn(),
  }),
}))

describe("WorkerPositionsTab", () => {
  beforeEach(() => {
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      data: [],
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders error state and triggers retry", async () => {
    const user = userEvent.setup()
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
      data: undefined,
    })

    render(<WorkerPositionsTab workRelationshipRefId="wr-1" legalEntityRefId="le-1" />)
    expect(screen.getByText("Could not load position assignments")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /retry/i }))
    expect(mockRefetch).toHaveBeenCalledTimes(1)
  })

  it("renders empty state and opens Assign seat modal", async () => {
    const user = userEvent.setup()
    render(<WorkerPositionsTab workRelationshipRefId="wr-1" legalEntityRefId="le-1" />)

    expect(
      screen.getByText("No position seats assigned to this work relationship yet.")
    ).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: /assign seat/i }))
    expect(screen.getByText("Assign position seat")).toBeInTheDocument()
  })

  it("renders seats, hides End button for closed seats, and navigates to Seat detail", async () => {
    const user = userEvent.setup()
    mockQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      refetch: mockRefetch,
      data: [
        {
          referenceId: "asg-1",
          positionRefId: "pos-1",
          positionCode: "ENG-1",
          positionTitle: "Lead Engineer",
          assignmentType: "Primary",
          isPrimary: true,
          isEffectiveAtEvaluatedTime: true,
          ftePercentage: 100,
          effectiveFrom: "2026-01-01T00:00:00Z",
          effectiveTo: null,
          reason: "Initial",
        },
        {
          referenceId: "asg-2",
          positionRefId: "pos-2",
          positionCode: "ENG-0",
          positionTitle: "Junior Engineer",
          assignmentType: "Primary",
          isPrimary: false,
          isEffectiveAtEvaluatedTime: false,
          ftePercentage: 100,
          effectiveFrom: "2025-01-01T00:00:00Z",
          effectiveTo: "2025-12-31T00:00:00Z",
          reason: null,
        },
      ],
    })

    render(<WorkerPositionsTab workRelationshipRefId="wr-1" legalEntityRefId="le-1" />)
    expect(screen.getAllByRole("button", { name: "End assignment" })).toHaveLength(1)

    await user.click(screen.getAllByRole("button", { name: "Seat" })[0])
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/organization/positions/$refId",
      params: { refId: "pos-1" },
    })
  })
})
