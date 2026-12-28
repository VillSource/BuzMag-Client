// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { OrgUnitsTable } from "@/components/organization/units/org-units-table"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

const units = [
  {
    refId: "u-1",
    code: "ENG",
    name: "Engineering",
    intlName: "Eng Intl",
    typeName: "Division",
    parentName: null,
    managerTitle: null,
    isActive: true,
  },
]

describe("OrgUnitsTable", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("renders desktop and mobile views and shows Vacant manager indicator", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()
    const { rerender } = render(
      <OrgUnitsTable
        units={units}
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
    expect(screen.getByText("Vacant")).toBeInTheDocument()
    expect(screen.getByText("Root")).toBeInTheDocument()
    await user.click(screen.getByText("Engineering"))
    expect(onInspect).toHaveBeenCalledWith("u-1")

    mockUseIsMobile.mockReturnValue(true)
    rerender(
      <OrgUnitsTable
        units={units}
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
    expect(screen.getByText("Vacant manager")).toBeInTheDocument()
  })
})
