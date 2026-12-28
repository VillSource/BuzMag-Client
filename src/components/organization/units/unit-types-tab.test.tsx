// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { UnitTypesTab } from "@/components/organization/units/unit-types-tab"

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => vi.fn() }))
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-debounced-value", () => ({ useDebouncedValue: <T,>(v: T) => v }))
vi.mock("@/hooks/use-org-unit-types", () => ({
  useOrgUnitTypesQuery: () => ({
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
    paged: {
      items: [
        {
          refId: "ut-1",
          code: "DEPT",
          name: "Department",
          intlName: "Dept",
          level: 2,
          isActive: true,
        },
      ],
      pageNumber: 1,
      totalPages: 1,
      totalCount: 1,
      hasPrevious: false,
      hasNext: false,
    },
  }),
  useOrgUnitTypeDetailQuery: () => ({ data: undefined }),
  useOrgUnitTypeMutations: () => ({
    createUnitType: vi.fn(),
    updateUnitType: vi.fn(),
    deleteUnitType: vi.fn(),
    activateUnitType: vi.fn(),
    deactivateUnitType: vi.fn(),
    isCreating: false,
    isUpdating: false,
    isDeleting: false,
  }),
}))
vi.mock("@/components/organization/units/unit-type-form-modal", () => ({
  UnitTypeFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="unit-type-form-modal" /> : null,
}))

describe("UnitTypesTab", () => {
  afterEach(cleanup)

  it("renders unit types table and opens create modal", async () => {
    const user = userEvent.setup()
    render(<UnitTypesTab />)
    expect(screen.getByText("Department")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Add unit type" }))
    expect(screen.getByTestId("unit-type-form-modal")).toBeInTheDocument()
  })
})
