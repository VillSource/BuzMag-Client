// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { PositionsOverlays } from "@/components/organization/positions/positions-overlays"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/organization/positions/position-detail-content", () => ({
  PositionDetailContent: () => <div data-testid="pos-detail" />,
}))
vi.mock("@/components/organization/positions/position-form-modal", () => ({
  PositionFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="pos-form" /> : null,
}))

const mutations = {
  createPosition: vi.fn(),
  updatePosition: vi.fn(),
  deletePosition: vi.fn(),
  activatePosition: vi.fn(),
  deactivatePosition: vi.fn(),
  isCreating: false,
  isUpdating: false,
  isDeleting: false,
}

describe("PositionsOverlays", () => {
  afterEach(cleanup)

  it("renders inspect panel, form modal, and delete dialog", async () => {
    const user = userEvent.setup()
    const onConfirmDelete = vi.fn()
    const { rerender } = render(
      <PositionsOverlays
        inspectRefId="p-1"
        editRefId={null}
        createOpen
        deleteTarget={null}
        defaultLeRefId="le-1"
        detail={undefined}
        isLoadingDetail={false}
        isDetailError={false}
        mutations={mutations}
        onRefetchDetail={vi.fn()}
        onCloseInspect={vi.fn()}
        onSelectInspect={vi.fn()}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onCloseForm={vi.fn()}
        onSetDeleteTarget={vi.fn()}
        onConfirmDelete={onConfirmDelete}
      />
    )
    expect(screen.getByTestId("pos-detail")).toBeInTheDocument()
    expect(screen.getByTestId("pos-form")).toBeInTheDocument()

    rerender(
      <PositionsOverlays
        inspectRefId={null}
        editRefId={null}
        createOpen={false}
        deleteTarget={{ refId: "p-1", label: "POS-1 — Lead" }}
        defaultLeRefId="le-1"
        detail={undefined}
        isLoadingDetail={false}
        isDetailError={false}
        mutations={mutations}
        onRefetchDetail={vi.fn()}
        onCloseInspect={vi.fn()}
        onSelectInspect={vi.fn()}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onCloseForm={vi.fn()}
        onSetDeleteTarget={vi.fn()}
        onConfirmDelete={onConfirmDelete}
      />
    )
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onConfirmDelete).toHaveBeenCalledTimes(1)
  })
})
