// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { WorkerDetailPage } from "@/components/people/workers/worker-detail-page"

const mockNavigate = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => false,
}))

vi.mock("@/hooks/use-people-workers", () => ({
  usePeopleWorkerDetailQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    data: {
      referenceId: "wr-1",
      personRefId: "per-1",
      legalEntityRefId: "le-1",
      workerCode: "EMP-007",
      fullName: "James Bond",
      internationalFullName: "James Bond",
      primaryWorkEmail: "jb@mi6.gov",
      workerType: "Employee",
      engagementCategory: "FullTimePermanent",
      currentStatus: "Active",
      isPrimaryRelationship: true,
      originalHireDate: "2020-01-01T00:00:00Z",
      hireDate: "2020-01-01T00:00:00Z",
      probationEndDate: null,
      expectedEndDate: null,
      noticePeriodDays: 30,
      terminationDate: null,
      terminationCategory: null,
      statusPeriods: [],
    },
  }),
  usePeopleWorkerMutations: () => ({
    isUpdatingTerms: false,
    isTransitionPending: false,
    updateTerms: vi.fn(),
  }),
}))

vi.mock("@/components/people/workers/worker-positions-tab", () => ({
  WorkerPositionsTab: () => <div />,
}))

vi.mock("@/components/people/workers/worker-costing-tab", () => ({
  WorkerCostingTab: () => <div />,
}))

vi.mock("@/components/people/workers/worker-schedule-tab", () => ({
  WorkerScheduleTab: () => <div />,
}))

vi.mock("@/components/people/workers/worker-leave-tab", () => ({
  WorkerLeaveTab: () => <div />,
}))

describe("WorkerDetailPage", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("renders worker header badges and navigates back to workers list", async () => {
    const user = userEvent.setup()
    render(<WorkerDetailPage refId="wr-1" />)

    expect(screen.getAllByText("EMP-007").length).toBeGreaterThanOrEqual(1)
    await user.click(screen.getByRole("button", { name: /back to workers/i }))
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/people/workers" })
  })
})
