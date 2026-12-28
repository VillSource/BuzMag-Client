// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { LegalEntityDetailPage } from "@/components/organization/legal-entities/legal-entity-detail-page"

const mockNavigate = vi.fn()
const mockDelete = vi.fn()

vi.mock("@tanstack/react-router", () => ({ useNavigate: () => mockNavigate }))
vi.mock("@/hooks/use-org-legal-entities", () => ({
  useOrgLegalEntityDetailQuery: () => ({
    data: {
      refId: "le-1",
      code: "ACME",
      countryCode: "TH",
      legalName: "Acme Corp",
      intlName: "Acme Intl",
      taxId: "123",
      baseCurrency: "THB",
      fiscalYearStartMonth: 1,
      profile: {},
      branches: [],
    },
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  }),
  useOrgLegalEntityMutations: () => ({
    createLegalEntity: vi.fn(),
    updateLegalEntity: vi.fn(),
    deleteLegalEntity: mockDelete,
    updateProfile: vi.fn(),
    isUpdating: false,
    isDeleting: false,
    isUpdatingProfile: false,
  }),
}))
vi.mock("@/components/organization/legal-entities/legal-entity-detail-content", () => ({
  LegalEntityDetailContent: () => <div data-testid="le-content" />,
}))
vi.mock("@/components/organization/legal-entities/legal-entity-form-modal", () => ({
  LegalEntityFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="le-edit-modal" /> : null,
}))

describe("LegalEntityDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockDelete.mockResolvedValue(undefined)
  })
  afterEach(cleanup)

  it("navigates back, opens edit modal, and confirms delete", async () => {
    const user = userEvent.setup()
    render(<LegalEntityDetailPage refId="le-1" />)

    expect(screen.getByRole("heading", { name: "Acme Corp" })).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Back to Legal Entities" }))
    expect(mockNavigate).toHaveBeenCalledWith({ to: "/organization/legal-entities" })

    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(screen.getByTestId("le-edit-modal")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Delete" }))
    const deleteBtns = screen.getAllByRole("button", { name: "Delete" })
    await user.click(deleteBtns[deleteBtns.length - 1])

    await waitFor(() => {
      expect(mockDelete).toHaveBeenCalledWith("le-1")
      expect(mockNavigate).toHaveBeenCalledWith({ to: "/organization/legal-entities" })
    })
  })
})
