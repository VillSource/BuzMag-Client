// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  LeaveBalancesRoute,
  LeaveRequestsRoute,
  LeaveSetupRoute,
  PeopleLayoutRoute,
  PersonDetailRoute,
  PersonsRoute,
  RosterRoute,
  ShiftsSchedulesRoute,
  TransactionsRoute,
  WorkerDetailRoute,
  WorkersRoute,
} from "@/components/people/routes/people-route-pages"

const mockUseParams = vi.fn()
const mockUseSearch = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  Outlet: () => <div data-testid="outlet" />,
  useParams: (...args: unknown[]) => mockUseParams(...args),
  useSearch: (...args: unknown[]) => mockUseSearch(...args),
}))

vi.mock("@/components/organization/shared/org-context-provider", () => ({
  OrganizationContextProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="org-context-provider">{children}</div>
  ),
}))

vi.mock("@/components/people/persons/persons-workspace", () => ({
  PersonsWorkspace: () => <div data-testid="persons-workspace" />,
}))

vi.mock("@/components/people/persons/person-detail-page", () => ({
  PersonDetailPage: ({ refId }: { refId: string }) => (
    <div data-testid="person-detail-page">{refId}</div>
  ),
}))

vi.mock("@/components/people/workers/workers-workspace", () => ({
  WorkersWorkspace: ({ initialHirePersonRefId }: { initialHirePersonRefId?: string }) => (
    <div data-testid="workers-workspace">{initialHirePersonRefId ?? "none"}</div>
  ),
}))

vi.mock("@/components/people/workers/worker-detail-page", () => ({
  WorkerDetailPage: ({ refId }: { refId: string }) => (
    <div data-testid="worker-detail-page">{refId}</div>
  ),
}))

vi.mock("@/components/people/transactions/transactions-workspace", () => ({
  TransactionsWorkspace: ({
    personRefId,
    workRelationshipRefId,
  }: {
    personRefId?: string
    workRelationshipRefId?: string
  }) => (
    <div data-testid="transactions-workspace">
      {personRefId ?? "none"}|{workRelationshipRefId ?? "none"}
    </div>
  ),
}))

vi.mock("@/components/people/time-attendance/shifts-schedules-workspace", () => ({
  ShiftsSchedulesWorkspace: () => <div data-testid="shifts-schedules-workspace" />,
}))

vi.mock("@/components/people/time-attendance/roster-workspace", () => ({
  RosterWorkspace: ({ initialEmployeeId }: { initialEmployeeId?: string }) => (
    <div data-testid="roster-workspace">{initialEmployeeId ?? "none"}</div>
  ),
}))

vi.mock("@/components/people/leave/requests/leave-requests-workspace", () => ({
  LeaveRequestsWorkspace: ({
    initialEmployeeId,
    initialStatus,
  }: {
    initialEmployeeId?: string
    initialStatus?: string
  }) => (
    <div data-testid="leave-requests-workspace">
      {initialEmployeeId ?? "none"}|{initialStatus ?? "none"}
    </div>
  ),
}))

vi.mock("@/components/people/leave/balances/leave-balances-workspace", () => ({
  LeaveBalancesWorkspace: ({
    initialEmployeeId,
    initialYear,
  }: {
    initialEmployeeId?: string
    initialYear?: number
  }) => (
    <div data-testid="leave-balances-workspace">
      {initialEmployeeId ?? "none"}|{initialYear ?? "none"}
    </div>
  ),
}))

vi.mock("@/components/people/leave/setup/leave-setup-workspace", () => ({
  LeaveSetupWorkspace: () => <div data-testid="leave-setup-workspace" />,
}))

describe("people-route-pages", () => {
  afterEach(() => {
    cleanup()
    vi.clearAllMocks()
  })

  it("wraps PeopleLayoutRoute Outlet in OrganizationContextProvider", () => {
    render(<PeopleLayoutRoute />)
    expect(screen.getByTestId("org-context-provider")).toContainElement(
      screen.getByTestId("outlet")
    )
  })

  it("renders static workspace routes", () => {
    render(
      <>
        <PersonsRoute />
        <ShiftsSchedulesRoute />
        <LeaveSetupRoute />
      </>
    )
    expect(screen.getByTestId("persons-workspace")).toBeInTheDocument()
    expect(screen.getByTestId("shifts-schedules-workspace")).toBeInTheDocument()
    expect(screen.getByTestId("leave-setup-workspace")).toBeInTheDocument()
  })

  it("forwards route params to detail pages", () => {
    mockUseParams.mockImplementation(({ from }: { from: string }) => {
      if (from === "/people/persons/$refId") return { refId: "per-42" }
      if (from === "/people/workers/$refId") return { refId: "wr-99" }
      return {}
    })

    render(
      <>
        <PersonDetailRoute />
        <WorkerDetailRoute />
      </>
    )
    expect(screen.getByTestId("person-detail-page")).toHaveTextContent("per-42")
    expect(screen.getByTestId("worker-detail-page")).toHaveTextContent("wr-99")
  })

  it("forwards search params to workspace routes", () => {
    mockUseSearch.mockImplementation(({ from }: { from: string }) => {
      switch (from) {
        case "/people/workers/":
          return { hirePersonRefId: "per-7" }
        case "/people/transactions/":
          return { personRefId: "per-8", workRelationshipRefId: "wr-8" }
        case "/people/roster/":
          return { employeeId: "emp-1" }
        case "/people/leave-requests/":
          return { employeeId: "emp-2", status: "Pending" }
        case "/people/leave-balances/":
          return { employeeId: "emp-3", year: 2026 }
        default:
          return {}
      }
    })

    render(
      <>
        <WorkersRoute />
        <TransactionsRoute />
        <RosterRoute />
        <LeaveRequestsRoute />
        <LeaveBalancesRoute />
      </>
    )

    expect(screen.getByTestId("workers-workspace")).toHaveTextContent("per-7")
    expect(screen.getByTestId("transactions-workspace")).toHaveTextContent("per-8|wr-8")
    expect(screen.getByTestId("roster-workspace")).toHaveTextContent("emp-1")
    expect(screen.getByTestId("leave-requests-workspace")).toHaveTextContent("emp-2|Pending")
    expect(screen.getByTestId("leave-balances-workspace")).toHaveTextContent("emp-3|2026")
  })
})
