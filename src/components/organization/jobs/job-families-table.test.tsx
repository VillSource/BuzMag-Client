// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { JobFamiliesTable } from "@/components/organization/jobs/job-families-table"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

const items = [
  { refId: "f-1", code: "ENG", name: "Engineering", intlName: "Eng Intl", isActive: true },
]

describe("JobFamiliesTable", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("renders desktop row and mobile card list and triggers inspect", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()
    const { rerender } = render(
      <JobFamiliesTable
        items={items}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    await user.click(screen.getByText("Engineering"))
    expect(onInspect).toHaveBeenCalledWith("f-1")

    mockUseIsMobile.mockReturnValue(true)
    rerender(
      <JobFamiliesTable
        items={items}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText("Eng Intl")).toBeInTheDocument()
  })
})
