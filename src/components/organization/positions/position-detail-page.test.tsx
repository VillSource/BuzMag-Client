// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PositionDetailPage } from "@/components/organization/positions/position-detail-page"

const mockNavigate = vi.fn()
const mockDelete = vi.fn()

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }))
vi.mock("@/hooks/use-org-positions", () => ({
  useOrgPositionDetailQuery: () => ({
    data: {
      refId: "pos-1",
      legalEntityRefId: "le-1",
      legalEntityCode: "ACME",
      legalEntityName: "Acme",
      code: "POS-01",
      title: "Engineering Lead",
      intlTitle: "Eng Lead",
      job: { refId: "j-1", code: "LEAD", name: "Lead" },
      jobGrade: { refId: "g-1", code: "G6", name: "Grade 6", rankOrder: 6 },
      headcount: 1,
      approvalLimit: null,
      isLeadership: true,
      isActive: true,
      directReports: [],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useOrgPositionMutations: () => ({
    createPosition: vi.fn(),
    updatePosition: vi.fn(),
    deletePosition: mockDelete,
    activatePosition: vi.fn(),
    deactivatePosition: vi.fn(),
    isUpdating: false,
    isDeleting: false,
  }),
}))
vi.mock("@/components/organization/positions/position-detail-content", () => ({
  PositionDetailContent: ({ onDelete }: { onDelete: () => void }) => (
    <button type="button" onClick={onDelete}>
      Trigger Delete
    </button>
  ),
}))
vi.mock("@/components/organization/positions/position-form-modal", () => ({
  PositionFormModal: () => null,
}))

describe("PositionDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDelete.mockResolvedValue(undefined)
  })
  afterEach(cleanup)

  it("renders header badges and confirms delete", async () => {
    const user = userEvent.setup()
    render(<PositionDetailPage refId="pos-1" />)

    expect(screen.getByRole("heading", { name: "Engineering Lead" })).toBeInTheDocument()
    expect(screen.getByText("Leadership")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Trigger Delete" }))
    await user.click(screen.getByRole("button", { name: "Delete" }))

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith("pos-1")
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/organization/positions" })
    })
  })
})
