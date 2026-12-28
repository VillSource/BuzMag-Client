// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { OrgUnitsTreeView } from "@/components/organization/units/org-units-tree-view"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

const nodes = [
  {
    refId: "u-root",
    code: "ENG",
    name: "Engineering",
    intlName: "Eng Intl",
    typeName: "Division",
    managerTitle: "VP Eng",
    managerCode: "POS-1",
    isActive: true,
    children: [
      {
        refId: "u-child",
        code: "PLAT",
        name: "Platform",
        intlName: "Plat Intl",
        typeName: "Team",
        managerTitle: null,
        isActive: false,
        children: [],
      },
    ],
  },
]

describe("OrgUnitsTreeView", () => {
  afterEach(cleanup)

  it("hides children when collapsed and expands them when expandedIds includes root", async () => {
    const user = userEvent.setup()
    const onToggleExpand = vi.fn()
    const onInspect = vi.fn()

    const { rerender } = render(
      <OrgUnitsTreeView
        nodes={nodes}
        expandedIds={new Set()}
        onToggleExpand={onToggleExpand}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onAddChild={vi.fn()}
        onEdit={vi.fn()}
        onMove={vi.fn()}
        onAssignManager={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByText("Engineering")).toBeInTheDocument()
    expect(screen.queryByText("Platform")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Expand" }))
    expect(onToggleExpand).toHaveBeenCalledWith("u-root")

    rerender(
      <OrgUnitsTreeView
        nodes={nodes}
        expandedIds={new Set(["u-root"])}
        onToggleExpand={onToggleExpand}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onAddChild={vi.fn()}
        onEdit={vi.fn()}
        onMove={vi.fn()}
        onAssignManager={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByText("Platform")).toBeInTheDocument()
    expect(screen.getByText("Vacant manager")).toBeInTheDocument()
    await user.click(screen.getByText("Platform"))
    expect(onInspect).toHaveBeenCalledWith("u-child")
  })
})
