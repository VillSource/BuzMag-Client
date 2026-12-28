// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { CostCentersOverlays } from "@/components/organization/cost-centers/cost-centers-overlays"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/organization/cost-centers/cost-center-form-modal", () => ({
  CostCenterFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="cc-form-modal" /> : null,
}))

const mockMutations = {
  createCostCenter: vi.fn(),
  updateCostCenter: vi.fn(),
  deleteCostCenter: vi.fn(),
  activateCostCenter: vi.fn(),
  deactivateCostCenter: vi.fn(),
  blockPosting: vi.fn(),
  unblockPosting: vi.fn(),
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
}

const detail = {
  refId: "cc-1",
  legalEntityRefId: "le-1",
  legalEntityCode: "ACME",
  legalEntityName: "Acme",
  code: "CC-1",
  name: "Finance",
  intlName: "Finance Intl",
  functionType: {
    key: "ADMIN",
    displayName: "Admin",
    financialStatementLine: "G&A",
    isDirectOperatingCost: false,
    requiresPeriodEndAllocation: true,
  },
  isActive: false,
  isPostingBlocked: false,
  children: [],
}

describe("CostCentersOverlays", () => {
  afterEach(cleanup)

  it("renders inspect panel, form modal, and delete dialog and wires callbacks", async () => {
    const user = userEvent.setup()
    const onOpenFullPage = vi.fn()
    const onConfirmDelete = vi.fn()

    const { rerender } = render(
      <CostCentersOverlays
        inspectRefId="cc-1"
        editRefId={null}
        createOpen
        deleteTarget={null}
        defaultLeRefId="le-1"
        detail={detail}
        isLoadingDetail={false}
        isDetailError={false}
        mutations={mockMutations}
        onRefetchDetail={vi.fn()}
        onCloseInspect={vi.fn()}
        onSelectInspect={vi.fn()}
        onOpenFullPage={onOpenFullPage}
        onEdit={vi.fn()}
        onCloseForm={vi.fn()}
        onSetDeleteTarget={vi.fn()}
        onConfirmDelete={onConfirmDelete}
      />
    )

    expect(screen.getByTestId("cc-form-modal")).toBeInTheDocument()
    expect(screen.getAllByText("Finance").length).toBeGreaterThan(0)

    rerender(
      <CostCentersOverlays
        inspectRefId={null}
        editRefId={null}
        createOpen={false}
        deleteTarget={{ refId: "cc-1", label: "CC-1 — Finance" }}
        defaultLeRefId="le-1"
        detail={detail}
        isLoadingDetail={false}
        isDetailError={false}
        mutations={mockMutations}
        onRefetchDetail={vi.fn()}
        onCloseInspect={vi.fn()}
        onSelectInspect={vi.fn()}
        onOpenFullPage={onOpenFullPage}
        onEdit={vi.fn()}
        onCloseForm={vi.fn()}
        onSetDeleteTarget={vi.fn()}
        onConfirmDelete={onConfirmDelete}
      />
    )
    expect(screen.getByText("Delete cost center?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onConfirmDelete).toHaveBeenCalledTimes(1)
  })
})
