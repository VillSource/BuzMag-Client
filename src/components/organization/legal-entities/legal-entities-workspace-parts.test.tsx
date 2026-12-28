// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  LegalEntitiesBody,
  LegalEntitiesOverlays,
} from "@/components/organization/legal-entities/legal-entities-workspace-parts"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/organization/legal-entities/legal-entity-detail-content", () => ({
  LegalEntityDetailContent: () => <div data-testid="le-detail-content" />,
}))
vi.mock("@/components/organization/legal-entities/legal-entity-form-modal", () => ({
  LegalEntityFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="le-form-modal" /> : null,
}))

const mockMutations = {
  createLegalEntity: vi.fn(),
  updateLegalEntity: vi.fn(),
  deleteLegalEntity: vi.fn(),
  updateProfile: vi.fn(),
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
  isUpdatingProfile: false,
}

describe("legal-entities-workspace-parts", () => {
  afterEach(cleanup)

  it("renders loading, error, and empty states in LegalEntitiesBody", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    const onCreate = vi.fn()
    const base = {
      items: [],
      onRetry,
      onCreate,
      onInspect: vi.fn(),
      onOpenFullPage: vi.fn(),
      onEdit: vi.fn(),
      onDelete: vi.fn(),
    }

    const { rerender } = render(<LegalEntitiesBody {...base} isLoading isError={false} />)
    expect(screen.getByRole("status", { name: "Loading records" })).toBeInTheDocument()

    rerender(<LegalEntitiesBody {...base} isLoading={false} isError />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<LegalEntitiesBody {...base} isLoading={false} isError={false} />)
    await user.click(screen.getByRole("button", { name: "Add legal entity" }))
    expect(onCreate).toHaveBeenCalledTimes(1)
  })

  it("renders LegalEntitiesOverlays with inspect panel, form modal, and delete confirmation", async () => {
    const user = userEvent.setup()
    const onConfirmDelete = vi.fn()
    const { rerender } = render(
      <LegalEntitiesOverlays
        inspectRefId="le-1"
        editRefId={null}
        createOpen
        deleteTarget={null}
        detail={undefined}
        isLoadingDetail={false}
        isDetailError={false}
        mutations={mockMutations}
        onRefetchDetail={vi.fn()}
        onOpenFullPage={vi.fn()}
        onCloseInspect={vi.fn()}
        onEdit={vi.fn()}
        onCloseForm={vi.fn()}
        onSetDeleteTarget={vi.fn()}
        onConfirmDelete={onConfirmDelete}
      />
    )

    expect(screen.getByTestId("le-detail-content")).toBeInTheDocument()
    expect(screen.getByTestId("le-form-modal")).toBeInTheDocument()

    rerender(
      <LegalEntitiesOverlays
        inspectRefId={null}
        editRefId={null}
        createOpen={false}
        deleteTarget={{ refId: "le-1", label: "ACME — Acme Corp" }}
        detail={undefined}
        isLoadingDetail={false}
        isDetailError={false}
        mutations={mockMutations}
        onRefetchDetail={vi.fn()}
        onOpenFullPage={vi.fn()}
        onCloseInspect={vi.fn()}
        onEdit={vi.fn()}
        onCloseForm={vi.fn()}
        onSetDeleteTarget={vi.fn()}
        onConfirmDelete={onConfirmDelete}
      />
    )
    expect(screen.getByText("Delete legal entity?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onConfirmDelete).toHaveBeenCalledTimes(1)
  })
})
