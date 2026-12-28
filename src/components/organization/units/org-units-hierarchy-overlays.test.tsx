// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { OrgUnitsHierarchyOverlays } from "@/components/organization/units/org-units-hierarchy-overlays"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/components/organization/units/org-unit-detail-content", () => ({
  OrgUnitDetailContent: () => <div data-testid="unit-detail" />,
}))
vi.mock("@/components/organization/units/org-unit-form-modal", () => ({
  OrgUnitFormModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="unit-form" /> : null,
}))
vi.mock("@/components/organization/units/org-unit-action-modals", () => ({
  OrgUnitMoveModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="unit-move" /> : null,
  OrgUnitManagerModal: ({ open }: { open: boolean }) =>
    open ? <div data-testid="unit-mgr" /> : null,
}))

const mutations = {
  createUnit: vi.fn(),
  updateUnit: vi.fn(),
  moveUnit: vi.fn(),
  assignManager: vi.fn(),
  activateUnit: vi.fn(),
  deactivateUnit: vi.fn(),
  deleteUnit: vi.fn(),
  isCreating: false,
  isUpdating: false,
  isMoving: false,
  isAssigningManager: false,
  isDeleting: false,
}

describe("OrgUnitsHierarchyOverlays", () => {
  afterEach(cleanup)

  it("renders delete dialog and invokes confirm callback", async () => {
    const user = userEvent.setup()
    const onConfirmDelete = vi.fn()
    render(
      <OrgUnitsHierarchyOverlays
        inspectRefId={null}
        editRefId={null}
        createOpen={false}
        createParent={null}
        moveTarget={null}
        managerTarget={null}
        deleteTarget={{ refId: "u-1", label: "ENG — Engineering" }}
        treeLegalEntityRefId="le-1"
        treeNodes={[]}
        detail={undefined}
        isLoadingDetail={false}
        isDetailError={false}
        mutations={mutations}
        onRefetchDetail={vi.fn()}
        onCloseInspect={vi.fn()}
        onSelectInspect={vi.fn()}
        onOpenFullPage={vi.fn()}
        onCloseForm={vi.fn()}
        onSetEditRefId={vi.fn()}
        onSetMoveTarget={vi.fn()}
        onSetManagerTarget={vi.fn()}
        onSetDeleteTarget={vi.fn()}
        onConfirmDelete={onConfirmDelete}
      />
    )

    expect(screen.getByText("Delete organization unit?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onConfirmDelete).toHaveBeenCalledTimes(1)
  })
})
