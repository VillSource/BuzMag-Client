// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { OrgUnitDetailPage } from "@/components/organization/units/org-unit-detail-page"

const mockNavigate = vi.fn()
const mockDelete = vi.fn()

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }))
vi.mock("@/hooks/use-org-units", () => ({
  useOrgUnitDetailQuery: () => ({
    data: {
      refId: "u-1",
      code: "ENG",
      name: "Engineering",
      intlName: "Eng",
      type: { refId: "ut-1", code: "DIV", name: "Division" },
      isActive: true,
      depth: 0,
      hierarchyPath: "/eng",
      children: [],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useOrgUnitMutations: () => ({
    createUnit: vi.fn(),
    updateUnit: vi.fn(),
    moveUnit: vi.fn(),
    assignManager: vi.fn(),
    activateUnit: vi.fn(),
    deactivateUnit: vi.fn(),
    deleteUnit: mockDelete,
    isUpdating: false,
    isMoving: false,
    isAssigningManager: false,
    isDeleting: false,
  }),
}))
vi.mock("@/components/organization/units/org-unit-detail-content", () => ({
  OrgUnitDetailContent: ({ onDelete }: { onDelete: () => void }) => (
    <button type="button" onClick={onDelete}>
      Trigger Delete
    </button>
  ),
}))
vi.mock("@/components/organization/units/org-unit-form-modal", () => ({
  OrgUnitFormModal: () => null,
}))
vi.mock("@/components/organization/units/org-unit-action-modals", () => ({
  OrgUnitMoveModal: () => null,
  OrgUnitManagerModal: () => null,
}))

describe("OrgUnitDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDelete.mockResolvedValue(undefined)
  })
  afterEach(cleanup)

  it("confirms deletion and navigates back to units list", async () => {
    const user = userEvent.setup()
    render(<OrgUnitDetailPage refId="u-1" />)

    expect(screen.getByRole("heading", { name: "Engineering" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Trigger Delete" }))
    await user.click(screen.getByRole("button", { name: "Delete" }))

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith("u-1")
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/organization/units" })
    })
  })
})
