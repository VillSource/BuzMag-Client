import { Outlet, useParams, useSearch } from "@tanstack/react-router"
import {
  JobFamiliesWorkspace,
  JobGradesWorkspace,
  JobsWorkspace,
  UnitTypesWorkspace,
} from "@/components/organization/configurations/org-config-workspaces"
import {
  ReferenceTypesWorkspace,
  type ReferenceTypesTab,
} from "@/components/organization/configurations/reference-types-workspace"
import { CostCenterDetailPage } from "@/components/organization/cost-centers/cost-center-detail-page"
import { CostCentersWorkspace } from "@/components/organization/cost-centers/cost-centers-workspace"
import {
  JobArchitectureDetailPage,
  JobDetailView,
} from "@/components/organization/jobs/job-architecture-detail-page"
import {
  FamilyDetailView,
  GradeDetailView,
  UnitTypeDetailView,
} from "@/components/organization/jobs/job-catalog-detail-views"
import { LegalEntitiesWorkspace } from "@/components/organization/legal-entities/legal-entities-workspace"
import { LegalEntityDetailPage } from "@/components/organization/legal-entities/legal-entity-detail-page"
import { PositionDetailPage } from "@/components/organization/positions/position-detail-page"
import {
  PositionsWorkspace,
  type PositionsWorkspaceTab,
} from "@/components/organization/positions/positions-workspace"
import { OrganizationContextProvider } from "@/components/organization/shared/org-context-provider"
import { OrgUnitDetailPage } from "@/components/organization/units/org-unit-detail-page"
import { OrgUnitsWorkspace } from "@/components/organization/units/org-units-workspace"

export function OrganizationLayoutRoute() {
  return (
    <OrganizationContextProvider>
      <Outlet />
    </OrganizationContextProvider>
  )
}

export function LegalEntitiesRoute() {
  return <LegalEntitiesWorkspace />
}

export function LegalEntityDetailRoute() {
  const { refId } = useParams({ from: "/organization/legal-entities/$refId" })
  return <LegalEntityDetailPage refId={refId} />
}

export function OrgUnitsRoute() {
  return <OrgUnitsWorkspace />
}

export function OrgUnitDetailRoute() {
  const { refId } = useParams({ from: "/organization/units/$refId" })
  return <OrgUnitDetailPage refId={refId} />
}

export function CostCentersRoute() {
  return <CostCentersWorkspace />
}

export function CostCenterDetailRoute() {
  const { refId } = useParams({ from: "/organization/cost-centers/$refId" })
  return <CostCenterDetailPage refId={refId} />
}

export function PositionsRoute() {
  const search = useSearch({ from: "/organization/positions/" })
  const initialTab: PositionsWorkspaceTab =
    search.tab === "vacancies" ? "vacancies" : "directory"
  return <PositionsWorkspace initialTab={initialTab} />
}

export function PositionDetailRoute() {
  const { refId } = useParams({ from: "/organization/positions/$refId" })
  return <PositionDetailPage refId={refId} />
}

export function JobsRoute() {
  return <JobsWorkspace />
}

export function JobDetailRoute() {
  const { refId } = useParams({ from: "/organization/jobs/$refId" })
  return <JobDetailView refId={refId} />
}

export function UnitTypesRoute() {
  return <UnitTypesWorkspace />
}

export function UnitTypeDetailRoute() {
  const { refId } = useParams({ from: "/organization/unit-types/$refId" })
  return <UnitTypeDetailView refId={refId} />
}

export function JobFamiliesRoute() {
  return <JobFamiliesWorkspace />
}

export function JobFamilyDetailRoute() {
  const { refId } = useParams({ from: "/organization/job-families/$refId" })
  return <FamilyDetailView refId={refId} />
}

export function JobGradesRoute() {
  return <JobGradesWorkspace />
}

export function JobGradeDetailRoute() {
  const { refId } = useParams({ from: "/organization/job-grades/$refId" })
  return <GradeDetailView refId={refId} />
}

export function ReferenceTypesRoute() {
  const search = useSearch({ from: "/organization/reference-types/" })
  const valid: ReferenceTypesTab[] = [
    "functions",
    "categories",
    "documents",
    "delegations",
  ]
  const initialTab: ReferenceTypesTab =
    search.tab && valid.includes(search.tab) ? search.tab : "functions"
  return <ReferenceTypesWorkspace initialTab={initialTab} />
}

export function JobArchitectureDetailRoute() {
  const { kind, refId } = useParams({
    from: "/organization/job-architecture/$kind/$refId",
  })
  return <JobArchitectureDetailPage kind={kind} refId={refId} />
}
