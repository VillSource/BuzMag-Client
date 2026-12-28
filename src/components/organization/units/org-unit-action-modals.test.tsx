// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import {
  OrgUnitManagerModal,
  OrgUnitMoveModal,
} from "@/components/organization/units/org-unit-action-modals"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-org-lookups", () => ({
  useOrgUnitOptions: () => ({
    options: [
      { value: "u-root", label: "Engineering" },
      { value: "u-child", label: "Platform" },
      { value: "u-other", label: "Sales" },
    ],
  }),
  useOrgPositionLookupOptions: () => ({
    options: [{ value: "pos-1", label: "VP Eng" }],
  }),
}))

describe("org-unit-action-modals", () => {
  afterEach(cleanup)

  it("blocks moving a unit into itself or its own subtree and submits valid move", async () => {
    const user = userEvent.setup()
    const onMove = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <OrgUnitMoveModal
        open
        unitRefId="u-root"
        unitLabel="ENG — Engineering"
        currentParentRefId={null}
        legalEntityRefId="le-1"
        treeNodes={[
          {
            refId: "u-root",
            code: "ENG",
            name: "Engineering",
            intlName: "Eng",
            typeName: "Division",
            isActive: true,
            children: [
              {
                refId: "u-child",
                code: "PLAT",
                name: "Platform",
                intlName: "Plat",
                typeName: "Team",
                isActive: true,
                children: [],
              },
            ],
          },
        ]}
        isPending={false}
        onOpenChange={onOpenChange}
        onMove={onMove}
      />
    )

    await user.click(screen.getByRole("combobox"))
    expect(await screen.findByRole("option", { name: "Sales" })).toBeInTheDocument()
    expect(screen.queryByRole("option", { name: "Engineering" })).not.toBeInTheDocument()
    expect(screen.queryByRole("option", { name: "Platform" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("option", { name: "Sales" }))
    await user.click(screen.getByRole("button", { name: "Move unit" }))

    await waitFor(() => {
      expect(onMove).toHaveBeenCalledWith("u-root", "u-other")
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })

  it("assigns manager with allowExternalManager toggle", async () => {
    const user = userEvent.setup()
    const onAssign = vi.fn().mockResolvedValue(undefined)
    const onOpenChange = vi.fn()

    render(
      <OrgUnitManagerModal
        open
        unitRefId="u-1"
        unitLabel="ENG"
        currentManagerRefId="pos-1"
        legalEntityRefId="le-1"
        isPending={false}
        onOpenChange={onOpenChange}
        onAssign={onAssign}
      />
    )

    await user.click(screen.getByRole("checkbox", { name: /Allow manager position/i }))
    await user.click(screen.getByRole("button", { name: "Save manager" }))

    await waitFor(() => {
      expect(onAssign).toHaveBeenCalledWith("u-1", "pos-1", true)
      expect(onOpenChange).toHaveBeenCalledWith(false)
    })
  })
})
