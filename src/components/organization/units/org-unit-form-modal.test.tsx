// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { OrgUnitFormModal } from "@/components/organization/units/org-unit-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgLegalEntityOptions: () => ({ options: [] }),
  useOrgUnitTypeOptions: () => ({ options: [{ value: "ut-1", label: "Division" }] }),
  useOrgUnitOptions: () => ({ options: [] }),
  useOrgCostCenterOptions: () => ({ options: [] }),
  useOrgPositionLookupOptions: () => ({ options: [] }),
}))

describe("OrgUnitFormModal", () => {
  afterEach(cleanup)

  it("blocks submit when required fields are whitespace-only", async () => {
    const user = userEvent.setup()
    render(
      <OrgUnitFormModal
        open
        unit={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onCreate={vi.fn()}
        onUpdate={vi.fn()}
      />
    )

    await user.type(screen.getByPlaceholderText("e.g. ENG-CORE"), "   ")
    expect(screen.getByRole("button", { name: "Create unit" })).toBeDisabled()
  })

  it("submits trimmed update payload when editing", async () => {
    const user = userEvent.setup()
    const onUpdate = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <OrgUnitFormModal
        open
        unit={{
          refId: "u-1",
          code: "ENG",
          name: "Engineering",
          intlName: "Eng Intl",
          type: { refId: "ut-1", code: "DIV", name: "Division" },
          isActive: true,
          depth: 0,
          hierarchyPath: "/eng",
          children: [],
        }}
        isPending={false}
        onOpenChange={onOpenChange}
        onCreate={vi.fn()}
        onUpdate={onUpdate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Save changes" }))
    await waitFor(() => {
      expect(onUpdate).toHaveBeenCalledWith("u-1", {
        code: "ENG",
        name: "Engineering",
        intlName: "Eng Intl",
        typeRefId: "ut-1",
        description: null,
        costCenterRefId: null,
      })
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })
})
