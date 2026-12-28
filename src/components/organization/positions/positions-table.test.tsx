// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { PositionsTable } from "@/components/organization/positions/positions-table"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

const items = [
  {
    refId: "p-1",
    code: "POS-01",
    title: "Principal Engineer",
    intlTitle: "Principal Eng",
    legalEntityName: "Acme Corp",
    jobCode: "PRINC",
    jobGradeCode: "G8",
    reportsToCode: "CTO",
    headcount: 1,
    isLeadership: true,
    isActive: true,
  },
]

describe("PositionsTable", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("renders desktop and mobile views and triggers inspect", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()
    const { rerender } = render(
      <PositionsTable
        items={items}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText("Leadership")).toBeInTheDocument()
    await user.click(screen.getByText("Principal Engineer"))
    expect(onInspect).toHaveBeenCalledWith("p-1")

    mockUseIsMobile.mockReturnValue(true)
    rerender(
      <PositionsTable
        items={items}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText(/HC 1/)).toBeInTheDocument()
  })
})
