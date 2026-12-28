// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LegalEntitiesWorkspace } from "@/components/organization/legal-entities/legal-entities-workspace"

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: <T,>(v: T) => v }))
vi.mock("@/hooks/use-org-legal-entities", () => ({
  useOrgLegalEntitiesQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    paged: {
      items: [
        {
          refId: "le-1",
          code: "ACME",
          countryCode: "TH",
          legalName: "Acme Corp",
          intlName: "Acme Corp",
          taxId: "123",
          baseCurrency: "THB",
          activeBranchCount: 1,
        },
      ],
      pageNumber: 1,
      totalPages: 1,
      totalCount: 1,
      hasPrevious: false,
      hasNext: false,
    },
  }),
  useOrgLegalEntityDetailQuery: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useOrgLegalEntityMutations: () => ({
    createLegalEntity: vi.fn(),
    updateLegalEntity: vi.fn(),
    deleteLegalEntity: vi.fn(),
    updateProfile: vi.fn(),
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
    isUpdatingProfile: false,
  }),
}))
vi.mock("@/components/organization/legal-entities/legal-entity-form-modal", () => ({
  LegalEntityFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="le-create-modal" /> : null,
}))

describe("LegalEntitiesWorkspace", () => {
  beforeEach(vi.clearAllMocks)
  afterEach(cleanup)

  it("renders entities list, filters by country, clears filters, and opens create modal", async () => {
    const user = userEvent.setup()
    render(<LegalEntitiesWorkspace />)

    expect(screen.getByRole("heading", { name: "Legal Entities" })).toBeInTheDocument()
    expect(screen.getAllByText("Acme Corp").length).toBeGreaterThan(0)

    const countryInput = screen.getByPlaceholderText("Country (e.g. TH)")
    await user.type(countryInput, "SG")
    expect(screen.getByRole("button", { name: "Clear" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Clear" }))
    expect(countryInput).toHaveValue("")

    await user.click(screen.getByRole("button", { name: "Add legal entity" }))
    expect(screen.getByTestId("le-create-modal")).toBeInTheDocument()
  })
})
