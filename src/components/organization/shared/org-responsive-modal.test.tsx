// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"

const mockUseIsMobile = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

describe("OrgResponsiveModal", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("renders Dialog on desktop with title, description, body, and footer", () => {
    render(
      <OrgResponsiveModal
        open
        onOpenChange={vi.fn()}
        title="Create Position"
        description="Add a new seat"
        footer={<button type="button">Save</button>}
      >
        <div>Modal Body</div>
      </OrgResponsiveModal>
    )

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("Create Position")).toBeInTheDocument()
    expect(screen.getByText("Add a new seat")).toBeInTheDocument()
    expect(screen.getByText("Modal Body")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument()
  })

  it("renders bottom Drawer on mobile with swipe handle", () => {
    mockUseIsMobile.mockReturnValue(true)
    render(
      <OrgResponsiveModal
        open
        onOpenChange={vi.fn()}
        title="Mobile Modal"
        description="Mobile description"
        footer={<button type="button">Confirm</button>}
      >
        <div>Mobile Body</div>
      </OrgResponsiveModal>
    )

    expect(screen.getByText("Mobile Modal")).toBeInTheDocument()
    expect(screen.getByText("Mobile description")).toBeInTheDocument()
    expect(screen.getByText("Mobile Body")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Confirm" })).toBeInTheDocument()
  })

  it("hides content when closed", () => {
    render(
      <OrgResponsiveModal open={false} onOpenChange={vi.fn()} title="Hidden">
        <div>Secret</div>
      </OrgResponsiveModal>
    )

    expect(screen.queryByText("Hidden")).not.toBeInTheDocument()
  })
})
