// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { CostCenterDetailResponse } from "@/api/generated/types/CostCenterDetailResponse"
import { CostCenterFormModal } from "@/components/organization/cost-centers/cost-center-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({
    options: [{ value: "le-1", label: "Acme Corp" }],
  }),
  useOrgCostCenterFunctionTypes: () => ({
    items: [
      {
        key: "OPS",
        displayName: "Operations",
        financialStatementLine: "COGS",
        isDirectOperatingCost: true,
        requiresPeriodEndAllocation: false,
      },
    ],
  }),
  useOrgCostCenterOptions: () => ({ options: [] }),
  useOrgUnitOptions: () => ({ options: [] }),
  useOrgPositionLookupOptions: () => ({ options: [] }),
}))

const existingItem: CostCenterDetailResponse = {
  refId: "cc-1",
  legalEntityRefId: "le-1",
  legalEntityCode: "ACME",
  legalEntityName: "Acme Corp",
  code: "CC-100",
  name: "Existing CC",
  intlName: "Existing Intl",
  functionType: {
    key: "OPS",
    displayName: "Operations",
    financialStatementLine: "COGS",
    isDirectOperatingCost: true,
    requiresPeriodEndAllocation: false,
  },
  isActive: true,
  isPostingBlocked: false,
  validFrom: "2026-01-01",
  validTo: "2026-12-31",
  children: [],
}

describe("CostCenterFormModal", () => {
  beforeEach(vi.clearAllMocks)
  afterEach(cleanup)

  it("returns null when closed", () => {
    const { container } = render(
      <CostCenterFormModal
        open={false}
        item={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("blocks submit when required fields are whitespace-only in create mode", async () => {
    const user = userEvent.setup()
    const onCreate = vi.fn()

    render(
      <CostCenterFormModal
        open
        item={null}
        defaultLegalEntityRefId="le-1"
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={onCreate}
        onUpdate={vi.fn()}
      />
    )

    await user.type(screen.getByPlaceholderText("e.g. CC-1000"), "   ")
    await user.type(screen.getByPlaceholderText("Cost center name"), "   ")
    await user.type(screen.getByPlaceholderText("International name"), "   ")

    expect(screen.getByRole("button", { name: "Create cost center" })).toBeDisabled()
    expect(onCreate).not.toHaveBeenCalled()
  })

  it("submits trimmed update payload when editing", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <CostCenterFormModal
        open
        item={existingItem}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    const nameInput = screen.getByPlaceholderText("Cost center name")
    await user.clear(nameInput)
    await user.type(nameInput, "  Renamed CC  ")
    await user.click(screen.getByRole("button", { name: "Save changes" }))

    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith(
        "cc-1",
        expect.objectContaining({
          code: "CC-100",
          name: "Renamed CC",
          intlName: "Existing Intl",
          functionType: "OPS",
        })
      )
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it("prevents submitting an inverted validity window (validFrom > validTo)", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)

    render(
      <CostCenterFormModal
        open
        item={{
          ...existingItem,
          validFrom: "2028-12-31",
          validTo: "2026-01-01",
        }}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    const submit = screen.getByRole("button", { name: "Save changes" })
    await user.click(submit)
    expect(onUpdate).not.toHaveBeenCalled()
  })

  it("disables submit and cancel while pending to prevent double submit", () => {
    render(
      <CostCenterFormModal
        open
        item={existingItem}
        isPending
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    expect(screen.getByRole("button", { name: /Save changes/i })).toBeDisabled()
  })
})
