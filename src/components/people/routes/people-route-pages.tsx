import { Outlet, useParams, useSearch } from "@tanstack/react-router"
import { OrganizationContextProvider } from "@/components/organization/shared/org-context-provider"
import { PersonDetailPage } from "@/components/people/persons/person-detail-page"
import { PersonsWorkspace } from "@/components/people/persons/persons-workspace"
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
