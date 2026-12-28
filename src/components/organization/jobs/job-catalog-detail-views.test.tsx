// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  FamilyDetailView,
  GradeDetailView,
  UnitTypeDetailView,
} from "@/components/organization/jobs/job-catalog-detail-views"

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/hooks/use-org-job-catalogs", () => ({
  useOrgJobFamilyDetailQuery: () => ({
    data: { refId: "f-1", code: "ENG", name: "Engineering", intlName: "Eng", isActive: true },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useOrgJobFamilyMutations: () => ({
    createFamily: vi.fn(),
    updateFamily: vi.fn(),
    deleteFamily: vi.fn(),
    activateFamily: vi.fn(),
    deactivateFamily: vi.fn(),
    isUpdating: false,
    isDeleting: false,
  }),
  useOrgJobGradeDetailQuery: () => ({
    data: {
      refId: "g-1",
      code: "G5",
      name: "Grade 5",
      intlName: "G5",
      rankOrder: 5,
      isActive: false,
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useOrgJobGradeMutations: () => ({
    createGrade: vi.fn(),
    updateGrade: vi.fn(),
    deleteGrade: vi.fn(),
    activateGrade: vi.fn(),
    deactivateGrade: vi.fn(),
    isUpdating: false,
    isDeleting: false,
  }),
}))
vi.mock("@/hooks/use-org-unit-types", () => ({
  useOrgUnitTypeDetailQuery: () => ({
    data: {
      refId: "ut-1",
      code: "DEPT",
      name: "Department",
      intlName: "Dept",
      level: 2,
      isActive: true,
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useOrgUnitTypeMutations: () => ({
    createUnitType: vi.fn(),
    updateUnitType: vi.fn(),
    deleteUnitType: vi.fn(),
    activateUnitType: vi.fn(),
    deactivateUnitType: vi.fn(),
    isUpdating: false,
    isDeleting: false,
  }),
}))
vi.mock("@/components/organization/jobs/job-family-form-modal", () => ({
  JobFamilyFormModal: () => null,
}))
vi.mock("@/components/organization/jobs/job-grade-form-modal", () => ({
  JobGradeFormModal: () => null,
}))
vi.mock("@/components/organization/units/unit-type-form-modal", () => ({
  UnitTypeFormModal: () => null,
}))

describe("job-catalog-detail-views", () => {
  afterEach(cleanup)

  it("renders FamilyDetailView, GradeDetailView, and UnitTypeDetailView", () => {
    render(
      <>
        <FamilyDetailView refId="f-1" />
        <GradeDetailView refId="g-1" />
        <UnitTypeDetailView refId="ut-1" />
      </>
    )

    expect(screen.getByRole("heading", { name: "Engineering" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Grade 5" })).toBeInTheDocument()
    expect(screen.getByRole("heading", { name: "Department" })).toBeInTheDocument()
  })
})
