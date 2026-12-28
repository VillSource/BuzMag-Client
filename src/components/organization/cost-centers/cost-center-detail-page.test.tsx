// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { CostCenterDetailPage } from "@/components/organization/cost-centers/cost-center-detail-page"

const mockNavigate = vi.fn()
const mockDelete = vi.fn()
const mockBlock = vi.fn()
const mockUnblock = vi.fn()
const mockActivate = vi.fn()
const mockDeactivate = vi.fn()
const mockDetailQuery = vi.fn()

vi.mock("@tanstack/react-router", () => ({
  useNavigate: () => mockNavigate,
}))

vi.mock("@/hooks/use-org-cost-centers", () => ({
  useOrgCostCenterDetailQuery: (id: string) => mockDetailQuery(id),
  useOrgCostCenterMutations: () => ({
    createCostCenter: vi.fn(),
    updateCostCenter: vi.fn(),
    deleteCostCenter: mockDelete,
    blockPosting: mockBlock,
    unblockPosting: mockUnblock,
    activateCostCenter: mockActivate,
    deactivateCostCenter: mockDeactivate,
    isUpdating: false,
    isDeleting: false,
  }),
}))

vi.mock("@/components/organization/cost-centers/cost-center-form-modal", () => ({
  CostCenterFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="cc-edit-modal" /> : null,
}))

const detailData = {
  refId: "cc-1",
  legalEntityRefId: "le-1",
  legalEntityCode: "ACME",
  legalEntityName: "Acme Corp",
  code: "CC-100",
  name: "Platform Ops",
  intlName: "Platform Intl",
  functionType: {
    key: "OPS",
    displayName: "Ops",
    financialStatementLine: "COGS",
    isDirectOperatingCost: true,
    requiresPeriodEndAllocation: false,
  },
  isActive: true,
  isPostingBlocked: true,
  children: [{ refId: "cc-child", code: "CC-101", name: "Sub", intlName: "Sub", isActive: true }],
}

describe("CostCenterDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDetailQuery.mockReturnValue({
      data: detailData,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    })
    mockDelete.mockResolvedValue(undefined)
  })
  afterEach(cleanup)

  it("renders header badges and handles back navigation, edit, posting, and active toggles", async () => {
    const user = userEvent.setup()
    render(<CostCenterDetailPage refId="cc-1" />)

    expect(screen.getByRole("heading", { name: "Platform Ops" })).toBeInTheDocument()
    expect(screen.getByText("Posting blocked")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Back to Cost Centers" }))
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/organization/cost-centers" })

    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(screen.getByTestId("cc-edit-modal")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Unblock posting" }))
    expect(mockUnblock).toHaveBeenCalledWith("cc-1")

    await user.click(screen.getByRole("button", { name: "Deactivate" }))
    expect(mockDeactivate).toHaveBeenCalledWith("cc-1")
  })

  it("confirms delete and navigates back to cost centers list", async () => {
    const user = userEvent.setup()
    render(<CostCenterDetailPage refId="cc-1" />)

    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(screen.getByText("Delete cost center?")).toBeInTheDocument()

    const confirmButtons = screen.getAllByRole("button", { name: "Delete" })
    await user.click(confirmButtons[confirmButtons.length - 1])

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith("cc-1")
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/organization/cost-centers" })
    })
  })
})
