import { Outlet, useParams, useSearch } from "@tanstack/react-router"
import { OrganizationContextProvider } from "@/components/organization/shared/org-context-provider"
import { LeaveBalancesWorkspace } from "@/components/people/leave/balances/leave-balances-workspace"
import { LeaveRequestsWorkspace } from "@/components/people/leave/requests/leave-requests-workspace"
import { LeaveSetupWorkspace } from "@/components/people/leave/setup/leave-setup-workspace"
import { PersonDetailPage } from "@/components/people/persons/person-detail-page"
import { PersonsWorkspace } from "@/components/people/persons/persons-workspace"
import { RosterWorkspace } from "@/components/people/time-attendance/roster-workspace"
import { ShiftsSchedulesWorkspace } from "@/components/people/time-attendance/shifts-schedules-workspace"
import { TransactionsWorkspace } from "@/components/people/transactions/transactions-workspace"
import { WorkerDetailPage } from "@/components/people/workers/worker-detail-page"
import { WorkersWorkspace } from "@/components/people/workers/workers-workspace"

export function PeopleLayoutRoute() {
  return (
    <OrganizationContextProvider>
      <Outlet />
    </OrganizationContextProvider>
  )
}

export function PersonsRoute() {
  return <PersonsWorkspace />
}

export function PersonDetailRoute() {
  const { refId } = useParams({ from: "/people/persons/$refId" })
  return <PersonDetailPage refId={refId} />
}

export function WorkersRoute() {
  const search = useSearch({ from: "/people/workers/" })
  return <WorkersWorkspace initialHirePersonRefId={search.hirePersonRefId} />
}

export function WorkerDetailRoute() {
  const { refId } = useParams({ from: "/people/workers/$refId" })
  return <WorkerDetailPage refId={refId} />
}

export function TransactionsRoute() {
  const search = useSearch({ from: "/people/transactions/" })
  return (
    <TransactionsWorkspace
      personRefId={search.personRefId}
      workRelationshipRefId={search.workRelationshipRefId}
    />
  )
}

export function ShiftsSchedulesRoute() {
  return <ShiftsSchedulesWorkspace />
}

export function RosterRoute() {
  const search = useSearch({ from: "/people/roster/" })
  return <RosterWorkspace initialEmployeeId={search.employeeId} />
}

export function LeaveRequestsRoute() {
  const search = useSearch({ from: "/people/leave-requests/" })
  return (
    <LeaveRequestsWorkspace
      initialEmployeeId={search.employeeId}
      initialStatus={search.status}
    />
  )
}

export function LeaveBalancesRoute() {
  const search = useSearch({ from: "/people/leave-balances/" })
  return (
    <LeaveBalancesWorkspace
      initialEmployeeId={search.employeeId}
      initialYear={search.year}
    />
  )
}

export function LeaveSetupRoute() {
  return <LeaveSetupWorkspace />
}
