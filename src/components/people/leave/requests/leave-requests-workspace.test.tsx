// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LeaveRequestsWorkspace } from "@/components/people/leave/requests/leave-requests-workspace"

const mockListQuery = vi.fn()
const mockRefetch = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "all",
    setActiveLegalEntityRefId: vi.fn(),
  }),
}))

vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-lookups", () => ({
  usePeopleWorkerOptions: () => ({ options: [] }),
}))

vi.mock("@/hooks/use-people-leave-setup", () => ({
  useLeaveTypesQuery: () => ({ paged: { items: [] } }),
}))

vi.mock("@/hooks/use-leave-options", () => ({
  useLeaveTypeLookupOptions: () => ({ options: [], selectOptions: [] }),
  useLeaveRequestStatusOptions: () => ({
    options: [{ value: "SUBMITTED", label: "Submitted" }],
    labelMap: { SUBMITTED: "Submitted" },
  }),
  useLeaveDayPortionOptions: () => ({ labelMap: new Map() }),
  useLeaveUnitTypeOptions: () => ({ labelMap: new Map() }),
}))

vi.mock("@/hooks/use-people-leave-requests", () => ({
  useLeaveRequestsListQuery: (args: unknown) => mockListQuery(args),
  useLeaveRequestDetailQuery: () => ({
    data: null,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useLeaveRequestMutations: () => ({
    isSaving: false,
    isActing: false,
    preview: vi.fn(),
    createDraft: vi.fn(),
    updateDraft: vi.fn(),
    submit: vi.fn(),
    approve: vi.fn(),
    reject: vi.fn(),
    returnRequest: vi.fn(),
    cancel: vi.fn(),
  }),
}))

vi.mock("@/components/people/leave/requests/leave-request-composer-modal", () => ({
  LeaveRequestComposerModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="composer-modal">Composer</div> : null,
}))

vi.mock("@/components/people/leave/requests/leave-request-detail-panel", () => ({
  LeaveRequestDetailPanel: ({
    open,
    request,
  }: {
    open: boolean
    request: { refId: string } | null
  }) => (open ? <div data-testid="detail-panel">{request?.refId}</div> : null),
}))

describe("LeaveRequestsWorkspace", () => {
  beforeEach(() => {
    mockListQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
      paged: {
        items: [],
        pageNumber: 1,
        totalPages: 1,
        totalCount: 0,
        hasPrevious: false,
        hasNext: false,
      },
    })
  })

  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("opens composer modal when clicking New Leave Request", async () => {
    const user = userEvent.setup()
    render(<LeaveRequestsWorkspace initialStatus="SUBMITTED" initialEmployeeId="emp-1" />)

    expect(mockListQuery).toHaveBeenCalledWith(
      expect.objectContaining({
        status: "SUBMITTED",
        employeeId: "emp-1",
      })
    )

    await user.click(screen.getAllByRole("button", { name: /new leave request/i })[0])
    expect(screen.getByTestId("composer-modal")).toBeInTheDocument()
  })

  it("opens detail panel when selecting a leave request row", async () => {
    const user = userEvent.setup()
    mockListQuery.mockReturnValue({
      isLoading: false,
      isError: false,
      error: null,
      refetch: mockRefetch,
      paged: {
        items: [
          {
            refId: "lr-10",
            requestNo: "LR-010",
            employeeRefId: "emp-1",
            leaveTypeRefId: "lt-1",
            status: "SUBMITTED",
            startDate: "2026-06-01T00:00:00Z",
            endDate: "2026-06-02T00:00:00Z",
            portion: "FULL_DAY",
            totalUnits: 2,
            unitType: "DAY",
          },
        ],
        pageNumber: 1,
        totalPages: 1,
        totalCount: 1,
        hasPrevious: false,
        hasNext: false,
      },
    })

    render(<LeaveRequestsWorkspace />)
    await user.click(screen.getByRole("button", { name: /LR-010/i }))
    expect(screen.getByTestId("detail-panel")).toHaveTextContent("lr-10")
  })
})
