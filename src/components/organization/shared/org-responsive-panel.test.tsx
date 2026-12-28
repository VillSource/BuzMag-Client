// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"

const mockUseIsMobile = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

describe("OrgResponsivePanel", () => {
  beforeEach(() => {
    mockUseIsMobile.mockReturnValue(false)
  })
  afterEach(cleanup)

  it("renders Sheet on desktop and invokes onOpenFullPage", async () => {
    const user = userEvent.setup()
    const onOpenFullPage = vi.fn()

    render(
      <OrgResponsivePanel
        open
        onOpenChange={vi.fn()}
        title="Unit Details"
        description="ENG-01"
        onOpenFullPage={onOpenFullPage}
        fullPageLabel="Open page"
      >
        <div>Panel Content</div>
      </OrgResponsivePanel>
    )

    expect(screen.getByText("Unit Details")).toBeInTheDocument()
    expect(screen.getByText("ENG-01")).toBeInTheDocument()
    expect(screen.getByText("Panel Content")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Open page" }))
    expect(onOpenFullPage).toHaveBeenCalledTimes(1)
  })

  it("renders bottom Drawer on mobile with full page button", async () => {
    const user = userEvent.setup()
    mockUseIsMobile.mockReturnValue(true)
    const onOpenFullPage = vi.fn()

    render(
      <OrgResponsivePanel
        open
        onOpenChange={vi.fn()}
        title="Mobile Details"
        onOpenFullPage={onOpenFullPage}
      >
        <div>Mobile Panel Content</div>
      </OrgResponsivePanel>
    )

    expect(screen.getByText("Mobile Details")).toBeInTheDocument()
    expect(screen.getByText("Mobile Panel Content")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Full page" }))
    expect(onOpenFullPage).toHaveBeenCalledTimes(1)
  })

  it("omits full page button when onOpenFullPage is undefined", () => {
    render(
      <OrgResponsivePanel open onOpenChange={vi.fn()} title="Simple Panel">
        <div>Body</div>
      </OrgResponsivePanel>
    )

    expect(screen.queryByRole("button", { name: "Full page" })).not.toBeInTheDocument()
  })
})
