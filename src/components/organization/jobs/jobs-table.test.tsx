// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { JobsTable } from "@/components/organization/jobs/jobs-table"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

const items = [
  {
    refId: "j-1",
    code: "SWE",
    name: "Software Engineer",
    intlName: "SWE Intl",
    familyName: "Engineering",
    jobGradeCode: "G5",
    jobGradeRankOrder: 5,
    isActive: true,
  },
]

describe("JobsTable", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("renders desktop and mobile views and triggers inspect", async () => {
    const user = userEvent.setup()
    const onInspect = vi.fn()
    const { rerender } = render(
      <JobsTable
        items={items}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    await user.click(screen.getByText("Software Engineer"))
    expect(onInspect).toHaveBeenCalledWith("j-1")

    mockUseIsMobile.mockReturnValue(true)
    rerender(
      <JobsTable
        items={items}
        onInspect={onInspect}
        onOpenFullPage={vi.fn()}
        onEdit={vi.fn()}
        onToggleActive={vi.fn()}
        onDelete={vi.fn()}
      />
    )
    expect(screen.getByText("G5")).toBeInTheDocument()
  })
})
