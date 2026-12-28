// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { TaxBranchResponse } from "@/api/generated/types/TaxBranchResponse"
import { TaxBranchFormModal } from "@/components/organization/legal-entities/tax-branch-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

const existingBranch: TaxBranchResponse = {
  refId: "br-1",
  branchCode: "00001",
  name: "Chiang Mai",
  intlName: "Chiang Mai Branch",
  isHeadOffice: false,
  isActive: true,
  address: { rawAddress: "456 Road" },
}

describe("TaxBranchFormModal", () => {
  afterEach(cleanup)

  it("returns null when closed", () => {
    const { container } = render(
      <TaxBranchFormModal
        open={false}
        branch={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onAdd={vi.fn()}
        onUpdate={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("disables submit when required fields are blank in create mode", () => {
    render(
      <TaxBranchFormModal
        open
        branch={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onAdd={vi.fn()}
        onUpdate={vi.fn()}
      />
    )
    expect(screen.getByRole("button", { name: "Add branch" })).toBeDisabled()
  })

  it("submits updated branch details and closes modal", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <TaxBranchFormModal
        open
        branch={existingBranch}
        isPending={false}
        onOpenChange={onOpenChange}
        onAdd={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Save branch" }))
    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith(
        "br-1",
        expect.objectContaining({ name: "Chiang Mai", intlName: "Chiang Mai Branch" })
      )
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })
})
