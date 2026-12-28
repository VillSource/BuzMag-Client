// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import {
  CostCenterDetailRoute,
  CostCentersRoute,
  JobArchitectureDetailRoute,
  JobDetailRoute,
  JobFamiliesRoute,
  JobFamilyDetailRoute,
  JobGradeDetailRoute,
  JobGradesRoute,
  JobsRoute,
  LegalEntitiesRoute,
  LegalEntityDetailRoute,
  OrganizationLayoutRoute,
  OrgUnitDetailRoute,
  OrgUnitsRoute,
  PositionDetailRoute,
  PositionsRoute,
  ReferenceTypesRoute,
  UnitTypeDetailRoute,
  UnitTypesRoute,
} from "@/components/organization/routes/organization-route-pages"

const mockUseParams = vi.fn()
const mockUseSearch = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  Outlet: () => <div data-testid="outlet" />,
  useParams: (arg: unknown) => mockUseParams(arg),
  useSearch: (arg: unknown) => mockUseSearch(arg),
}))

vi.mock("@/components/organization/configurations/org-config-workspaces", () => ({
  UnitTypesWorkspace: () => <div data-testid="unit-types-ws" />,
  JobFamiliesWorkspace: () => <div data-testid="job-families-ws" />,
  JobGradesWorkspace: () => <div data-testid="job-grades-ws" />,
  JobsWorkspace: () => <div data-testid="jobs-ws" />,
}))
vi.mock("@/components/organization/configurations/reference-types-workspace", () => ({
  ReferenceTypesWorkspace: ({ initialTab }: { initialTab: string }) => (
    <div data-testid="ref-types-ws">{initialTab}</div>
  ),
}))
vi.mock("@/components/organization/cost-centers/cost-centers-workspace", () => ({
  CostCentersWorkspace: () => <div data-testid="cost-centers-ws" />,
}))
vi.mock("@/components/organization/cost-centers/cost-center-detail-page", () => ({
  CostCenterDetailPage: ({ refId }: { refId: string }) => (
    <div data-testid="cost-center-detail">{refId}</div>
  ),
}))
vi.mock("@/components/organization/jobs/job-architecture-detail-page", () => ({
  JobArchitectureDetailPage: ({ kind, refId }: { kind: string; refId: string }) => (
    <div data-testid="job-arch-detail">{`${kind}:${refId}`}</div>
  ),
  JobDetailView: ({ refId }: { refId: string }) => <div data-testid="job-detail">{refId}</div>,
}))
vi.mock("@/components/organization/jobs/job-catalog-detail-views", () => ({
  FamilyDetailView: ({ refId }: { refId: string }) => (
    <div data-testid="family-detail">{refId}</div>
  ),
  GradeDetailView: ({ refId }: { refId: string }) => <div data-testid="grade-detail">{refId}</div>,
  UnitTypeDetailView: ({ refId }: { refId: string }) => (
    <div data-testid="unit-type-detail">{refId}</div>
  ),
}))
vi.mock("@/components/organization/legal-entities/legal-entities-workspace", () => ({
  LegalEntitiesWorkspace: () => <div data-testid="legal-entities-ws" />,
}))
vi.mock("@/components/organization/legal-entities/legal-entity-detail-page", () => ({
  LegalEntityDetailPage: ({ refId }: { refId: string }) => (
    <div data-testid="legal-entity-detail">{refId}</div>
  ),
}))
vi.mock("@/components/organization/positions/positions-workspace", () => ({
  PositionsWorkspace: ({ initialTab }: { initialTab: string }) => (
    <div data-testid="positions-ws">{initialTab}</div>
  ),
}))
vi.mock("@/components/organization/positions/position-detail-page", () => ({
  PositionDetailPage: ({ refId }: { refId: string }) => (
    <div data-testid="position-detail">{refId}</div>
  ),
}))
vi.mock("@/components/organization/units/org-units-workspace", () => ({
  OrgUnitsWorkspace: () => <div data-testid="org-units-ws" />,
}))
vi.mock("@/components/organization/units/org-unit-detail-page", () => ({
  OrgUnitDetailPage: ({ refId }: { refId: string }) => (
    <div data-testid="org-unit-detail">{refId}</div>
  ),
}))

describe("organization-route-pages", () => {
  beforeEach(() => {
    mockUseParams.mockReturnValue({ refId: "ref-1", kind: "jobs" })
    mockUseSearch.mockReturnValue({})
  })
  afterEach(cleanup)

  it("renders workspace routes and layout outlet", () => {
    render(
      <>
        <OrganizationLayoutRoute />
        <LegalEntitiesRoute />
        <OrgUnitsRoute />
        <CostCentersRoute />
        <JobsRoute />
        <UnitTypesRoute />
        <JobFamiliesRoute />
        <JobGradesRoute />
      </>
    )

    expect(screen.getByTestId("outlet")).toBeInTheDocument()
    expect(screen.getByTestId("legal-entities-ws")).toBeInTheDocument()
    expect(screen.getByTestId("org-units-ws")).toBeInTheDocument()
    expect(screen.getByTestId("cost-centers-ws")).toBeInTheDocument()
    expect(screen.getByTestId("jobs-ws")).toBeInTheDocument()
    expect(screen.getByTestId("unit-types-ws")).toBeInTheDocument()
    expect(screen.getByTestId("job-families-ws")).toBeInTheDocument()
    expect(screen.getByTestId("job-grades-ws")).toBeInTheDocument()
  })

  it("passes route params to detail routes", () => {
    render(
      <>
        <LegalEntityDetailRoute />
        <OrgUnitDetailRoute />
        <CostCenterDetailRoute />
        <PositionDetailRoute />
        <JobDetailRoute />
        <UnitTypeDetailRoute />
        <JobFamilyDetailRoute />
        <JobGradeDetailRoute />
        <JobArchitectureDetailRoute />
      </>
    )

    expect(screen.getByTestId("legal-entity-detail")).toHaveTextContent("ref-1")
    expect(screen.getByTestId("org-unit-detail")).toHaveTextContent("ref-1")
    expect(screen.getByTestId("cost-center-detail")).toHaveTextContent("ref-1")
    expect(screen.getByTestId("position-detail")).toHaveTextContent("ref-1")
    expect(screen.getByTestId("job-detail")).toHaveTextContent("ref-1")
    expect(screen.getByTestId("unit-type-detail")).toHaveTextContent("ref-1")
    expect(screen.getByTestId("family-detail")).toHaveTextContent("ref-1")
    expect(screen.getByTestId("grade-detail")).toHaveTextContent("ref-1")
    expect(screen.getByTestId("job-arch-detail")).toHaveTextContent("jobs:ref-1")
  })

  it("validates search tab values and falls back for unknown tabs", () => {
    mockUseSearch.mockReturnValue({ tab: "vacancies" })
    const { rerender } = render(<PositionsRoute />)
    expect(screen.getByTestId("positions-ws")).toHaveTextContent("vacancies")

    mockUseSearch.mockReturnValue({ tab: "invalid" })
    rerender(<PositionsRoute />)
    expect(screen.getByTestId("positions-ws")).toHaveTextContent("directory")

    mockUseSearch.mockReturnValue({ tab: "delegations" })
    rerender(<ReferenceTypesRoute />)
    expect(screen.getByTestId("ref-types-ws")).toHaveTextContent("delegations")

    mockUseSearch.mockReturnValue({ tab: "bogus" })
    rerender(<ReferenceTypesRoute />)
    expect(screen.getByTestId("ref-types-ws")).toHaveTextContent("functions")
  })
})
