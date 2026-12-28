// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { OrgUnitsHierarchyToolbar } from "@/components/organization/units/org-units-hierarchy-toolbar"

describe("OrgUnitsHierarchyToolbar", () => {
  afterEach(cleanup)

  it("switches view mode, toggles expand/active filters, and triggers create", async () => {
    const user = userEvent.setup()
    const onViewModeChange = vi.fn()
    const onToggleExpandAll = vi.fn()
    const onToggleActiveOnly = vi.fn()
    const onOpenCreate = vi.fn()

    render(
      <OrgUnitsHierarchyToolbar
        viewMode="tree"
        legalEntityValue="le-1"
        legalEntityOptions={[{ value: "le-1", label: "Acme" }]}
        keyword=""
        activeOnly
        isExpanded={false}
        onLegalEntityChange={vi.fn()}
        onKeywordChange={vi.fn()}
        onViewModeChange={onViewModeChange}
        onToggleExpandAll={onToggleExpandAll}
        onToggleActiveOnly={onToggleActiveOnly}
        onOpenCreate={onOpenCreate}
      />
    )

    await user.click(screen.getByRole("button", { name: "Table" }))
    expect(onViewModeChange).toHaveBeenCalledWith("table")
    await user.click(screen.getByRole("button", { name: "Expand" }))
    expect(onToggleExpandAll).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole("button", { name: "Active only" }))
    expect(onToggleActiveOnly).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole("button", { name: "Add unit" }))
    expect(onOpenCreate).toHaveBeenCalledTimes(1)
  })
})
