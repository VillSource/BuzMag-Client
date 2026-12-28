// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { LegalEntityDetailResponse } from "@/api/generated/types/LegalEntityDetailResponse"
import { LegalEntityDetailContent } from "@/components/organization/legal-entities/legal-entity-detail-content"

vi.mock("@/hooks/use-master-data-holiday-calendars", () => ({
  useHolidayCalendarDetail: () => ({ data: undefined }),
}))
vi.mock("@/hooks/use-org-holiday-calendar", () => ({
  useOrgHolidayCalendarMutations: () => ({
    setEntityHolidayCalendar: vi.fn(),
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
vi.mock("@/components/organization/legal-entities/org-holiday-calendar-modal", () => ({
  OrgHolidayCalendarModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="holiday-modal" /> : null,
}))

const entity: LegalEntityDetailResponse = {
  refId: "le-1",
  code: "ACME",
  countryCode: "TH",
  legalName: "Acme Corp",
  intlName: "Acme Intl",
  taxId: "0105551234567",
  baseCurrency: "THB",
  regNumber: null,
  fiscalYearStartMonth: null,
  timeZoneId: "Asia/Bangkok",
  createdOnUtc: "2026-01-01T00:00:00Z",
  lastModifiedOnUtc: "2026-01-02T00:00:00Z",
  profile: { tradeName: "Acme" },
  branches: [],
}

describe("LegalEntityDetailContent", () => {
  afterEach(cleanup)

  it("renders loading and error states with Retry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const base = {
      entity: undefined,
      isSavingProfile: false,
      onRetry,
      onEdit: vi.fn(),
      onDelete: vi.fn(),
      onSaveProfile: vi.fn(),
    }

    const { rerender } = render(<LegalEntityDetailContent {...base} isLoading isError={false} />)
    expect(screen.getByRole("status", { name: "Loading details" })).toBeInTheDocument()

    rerender(<LegalEntityDetailContent {...base} isLoading={false} isError />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("renders overview, opens holiday modal, and switches to profile and branches tabs", async () => {
    const user = userEvent.setup()
    const onEdit = vi.fn()
    const onDelete = vi.fn()

    render(
      <LegalEntityDetailContent
        entity={entity}
        isLoading={false}
        isError={false}
        isSavingProfile={false}
        onRetry={vi.fn()}
        onEdit={onEdit}
        onDelete={onDelete}
        onSaveProfile={vi.fn()}
      />
    )

    expect(screen.getByText("Not assigned")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Assign" }))
    expect(screen.getByTestId("holiday-modal")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Edit entity" }))
    expect(onEdit).toHaveBeenCalledWith(entity)

    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onDelete).toHaveBeenCalledWith(entity)

    await user.click(screen.getByRole("tab", { name: "Profile" }))
    expect(screen.getByRole("button", { name: "Save profile" })).toBeInTheDocument()

    await user.click(screen.getByRole("tab", { name: /Branches/i }))
    expect(screen.getByText("No tax branches registered for this entity yet.")).toBeInTheDocument()
  })
})
