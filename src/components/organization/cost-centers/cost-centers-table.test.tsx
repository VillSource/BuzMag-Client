// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { CostCenterSummaryResponse } from "@/api/generated/types/CostCenterSummaryResponse"
import { CostCentersTable } from "@/components/organization/cost-centers/cost-centers-table"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

const items: CostCenterSummaryResponse[] = [
  {
    refId: "cc-1",
    code: "CC-100",
    name: "Engineering",
    intlName: "Engineering Intl",
    legalEntityRefId: "le-1",
    legalEntityName: "Acme Corp",
    functionType: "RND",
    isActive: true,
    isPostingBlocked: true,
  },
]

describe("CostCentersTable", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("renders desktop table rows and triggers inspect on row click", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()
    render(
      <CostCentersTable
        items={items}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onTogglePosting={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByText("CC-100")).toBeInTheDocument()
    expect(screen.getByText("Blocked")).toBeInTheDocument()
    await user.click(screen.getByText("Engineering"))
    expect(onInspect).toHaveBeenCalledWith("cc-1")
  })

  it("renders mobile card list when useIsMobile is true", async () => {
    const user = userEvent.setup()
    mockUseIsMobile.mockReturnValue(true)
    const onInspect = vi.fn()

    render(
      <CostCentersTable
        items={items}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onTogglePosting={vi.fn()}
        onDelete={vi.fn()}
      />
    )

    expect(screen.getByText("Posting blocked")).toBeInTheDocument()
    await user.click(screen.getByText("Engineering"))
    expect(onInspect).toHaveBeenCalledWith("cc-1")
  })
})
