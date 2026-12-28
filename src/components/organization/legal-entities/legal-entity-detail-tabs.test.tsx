// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import { LegalEntityBranchesTab } from "@/components/organization/legal-entities/legal-entity-detail-tabs"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-org-holiday-calendar", () => ({
  useOrgHolidayCalendarMutations: () => ({
    setBranchHolidayCalendar: vi.fn(),
    isPending: false,
  }),
}))
vi.mock("@/hooks/use-org-legal-entities", () => ({
  useOrgTaxBranchMutations: () => ({
    addBranch: vi.fn(),
    updateBranch: vi.fn(),
    closeBranch: vi.fn(),
    activateBranch: vi.fn(),
    removeBranch: vi.fn(),
    isAdding: false,
    isUpdating: false,
    isRemoving: false,
  }),
}))
vi.mock("@/components/organization/legal-entities/tax-branch-form-modal", () => ({
  TaxBranchFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="branch-modal" /> : null,
}))
vi.mock("@/components/organization/legal-entities/org-holiday-calendar-modal", () => ({
  OrgHolidayCalendarModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="holiday-modal" /> : null,
}))

const entityWithBranch: LegalEntityDetailResponse = {
  refId: "le-1",
  code: "ACME",
  countryCode: "TH",
  legalName: "Acme Corp",
  intlName: "Acme",
  taxId: "123",
  baseCurrency: "THB",
  fiscalYearStartMonth: 1,
  profile: {},
  branches: [
    {
      refId: "br-1",
      branchCode: "00000",
      name: "Head Office",
      intlName: "HQ",
      isHeadOffice: true,
      isActive: true,
      address: { rawAddress: "123 Main St" },
      registeredDate: "2026-01-01",
    },
  ],
}

describe("LegalEntityBranchesTab", () => {
  afterEach(cleanup)

  it("renders branch count, Head Office badge, and opens add branch modal", async () => {
    const user = userEvent.setup()
    render(<LegalEntityBranchesTab entity={entityWithBranch} />)

    expect(screen.getByText("1 registered branch")).toBeInTheDocument()
    expect(screen.getAllByText("Head Office").length).toBeGreaterThan(0)

    await user.click(screen.getByRole("button", { name: "Add branch" }))
    expect(screen.getByTestId("branch-modal")).toBeInTheDocument()
  })

  it("shows empty state when no branches exist", () => {
    render(<LegalEntityBranchesTab entity={{ ...entityWithBranch, branches: [] }} />)
    expect(screen.getByText("0 registered branches")).toBeInTheDocument()
    expect(screen.getByText("No tax branches registered for this entity yet.")).toBeInTheDocument()
  })
})
