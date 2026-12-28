// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { UnitTypesTable } from "@/components/organization/units/unit-types-table"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

const items = [
  {
    refId: "ut-1",
    code: "DEPT",
    name: "Department",
    intlName: "Dept Intl",
    level: 2,
    isActive: true,
  },
]

describe("UnitTypesTable", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("renders desktop and mobile views and triggers inspect", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()
    const { rerender } = render(
      <UnitTypesTable
        items={items}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    await user.click(screen.getByText("Department"))
    expect(onInspect).toHaveBeenCalledWith("ut-1")

    mockUseIsMobile.mockReturnValue(true)
    rerender(
      <UnitTypesTable
        items={items}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText("Level 2")).toBeInTheDocument()
  })
})
