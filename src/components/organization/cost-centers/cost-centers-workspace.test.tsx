// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CostCentersWorkspace } from "@/components/organization/cost-centers/cost-centers-workspace"

const mockNavigate = vi.fn()
const mockDelete = vi.fn()

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: <T,>(v: T) => v }))
vi.mock("@/lib/organization/org-legal-entity-context", () => ({
  useOrganizationContext: () => ({
    activeLegalEntityRefId: "all",
    setActiveLegalEntityRefId: vi.fn(),
  }),
  resolveRequiredLegalEntityRefId: () => "le-1",
}))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [{ value: "le-1", label: "Acme" }] }),
  useOrgCostCenterFunctionTypes: () => ({ items: [] }),
}))
vi.mock("@/hooks/use-org-cost-centers", () => ({
  useOrgCostCentersQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    paged: {
      items: [
        {
          refId: "cc-1",
          code: "CC-1",
          name: "Alpha CC",
          intlName: "Alpha",
          legalEntityRefId: "le-1",
          legalEntityName: "Acme",
          functionType: "OPS",
          isActive: true,
          isPostingBlocked: false,
        },
      ],
      pageNumber: 1,
      totalPages: 1,
      totalCount: 1,
      hasPrevious: false,
      hasNext: false,
    },
  }),
  useOrgCostCenterDetailQuery: () => ({
    data: undefined,
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useOrgCostCenterMutations: () => ({
    createCostCenter: vi.fn(),
    updateCostCenter: vi.fn(),
    deleteCostCenter: mockDelete,
    activateCostCenter: vi.fn(),
    deactivateCostCenter: vi.fn(),
    blockPosting: vi.fn(),
    unblockPosting: vi.fn(),
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
  }),
}))
vi.mock("@/components/organization/cost-centers/cost-center-form-modal", () => ({
  CostCenterFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="cc-create-modal" /> : null,
}))

describe("CostCentersWorkspace", () => {
  beforeEach(vi.clearAllMocks)
  afterEach(cleanup)

  it("renders workspace header, row data, and opens create modal", async () => {
    const user = userEvent.setup()
    render(<CostCentersWorkspace />)

    expect(screen.getByRole("heading", { name: "Cost Centers" })).toBeInTheDocument()
    expect(screen.getByText("Alpha CC")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Add cost center" }))
    expect(screen.getByTestId("cc-create-modal")).toBeInTheDocument()
  })
})
