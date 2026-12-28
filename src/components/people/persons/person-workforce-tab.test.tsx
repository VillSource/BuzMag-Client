// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PersonWorkforceTab } from "@/components/people/persons/person-workforce-tab"

const mockNavigate = vi.fn()
const mockWorkersQuery = vi.fn()
const mockReporting = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({ activeLegalEntityRefId: "le-1" }),
}))

vi.mock("@/hooks/use-people-workers", () => ({
  usePeoplePersonWorkersQuery: (id: string) => mockWorkersQuery(id),
}))

vi.mock("@/hooks/use-people-reporting", () => ({
  usePeoplePersonReportingQueries: (id: string, le: string) => mockReporting(id, le),
}))

describe("PersonWorkforceTab", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders empty states when person has no relationships, manager, or direct reports", () => {
    mockWorkersQuery.mockReturnValue({ data: [], isLoading: false })
    mockReporting.mockReturnValue({
      effectiveManager: undefined,
      isLoadingManager: false,
      directReports: [],
      isLoadingDirectReports: false,
    })

    render(<PersonWorkforceTab personRefId="per-1" />)
    expect(screen.getByText("Not yet hired into any legal entity.")).toBeInTheDocument()
    expect(
      screen.getByText("No active reporting manager resolved for this person.")
    ).toBeInTheDocument()
    expect(
      screen.getByText("No direct reports currently assigned beneath this person.")
    ).toBeInTheDocument()
  })

  it("renders work relationships, delegated manager, direct reports, and navigates properly", async () => {
    const user = userEvent.setup()
    mockWorkersQuery.mockReturnValue({
      isLoading: false,
      data: [
        {
          referenceId: "wr-1",
          workerCode: "EMP001",
          currentStatus: "Active",
          workerType: "Employee",
          isPrimaryRelationship: true,
          primaryPositionCode: "SE-1",
          primaryPositionTitle: "Engineer",
          hireDate: "2025-01-01T00:00:00Z",
        },
      ],
    })
    mockReporting.mockReturnValue({
      isLoadingManager: false,
      effectiveManager: {
        isDelegated: true,
        resolutionSource: "PositionHierarchy",
        effectiveApproverPosition: { code: "DIR-1", title: "Director" },
        primaryApproverWorker: { personRefId: "per-mgr", fullName: "Boss Lady" },
      },
      isLoadingDirectReports: false,
      directReports: [
        {
          workRelationshipRefId: "wr-dr",
          personRefId: "per-dr",
          fullName: "Junior Dev",
          workerCode: "EMP002",
          status: "Active",
          primaryWorkEmail: "jr@co.com",
          primarySeat: null,
        },
      ],
    })

    render(<PersonWorkforceTab personRefId="per-1" />)
    expect(screen.getByText("Delegated")).toBeInTheDocument()
    expect(screen.getByText("Boss Lady")).toBeInTheDocument()
    expect(screen.getByText("Junior Dev")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /hire into company/i }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/workers",
      search: { hirePersonRefId: "per-1" },
    })

    await user.click(screen.getByRole("button", { name: "Profile" }))
    expect(mockNavigate).toHaveBeenCalledWith({
      to: "/people/persons/$refId",
      params: { refId: "per-mgr" },
    })
  })
})
