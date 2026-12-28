// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkflowResponsivePanel } from "./workflow-responsive-panel"

const mockUseIsMobile = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => mockUseIsMobile(),
}))

beforeEach(() => {
  mockUseIsMobile.mockReturnValue(false)
})

afterEach(() => {
  cleanup()
})

describe("WorkflowResponsivePanel", () => {
  it("renders Sheet on desktop and triggers onOpenFullPage", async () => {
    const user = userEvent.setup()
    const onOpenFullPage = vi.fn()
    render(
      <WorkflowResponsivePanel
        open
        onOpenChange={vi.fn()}
        title="Blueprint Preview"
        description="Inspect nodes"
        onOpenFullPage={onOpenFullPage}
      >
        <div>Preview body</div>
      </WorkflowResponsivePanel>
    )
    expect(screen.getByText("Blueprint Preview")).toBeInTheDocument()
    expect(screen.getByText("Inspect nodes")).toBeInTheDocument()
    expect(screen.getByText("Preview body")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Open Studio" }))
    expect(onOpenFullPage).toHaveBeenCalledTimes(1)
  })

  it("renders Drawer on mobile with custom fullPageLabel", async () => {
    mockUseIsMobile.mockReturnValue(true)
    const user = userEvent.setup()
    const onOpenFullPage = vi.fn()
    render(
      <WorkflowResponsivePanel
        open
        onOpenChange={vi.fn()}
        title="Instance Panel"
        fullPageLabel="Inspect Run"
        onOpenFullPage={onOpenFullPage}
      >
        <div>Mobile body</div>
      </WorkflowResponsivePanel>
    )
    expect(screen.getByText("Instance Panel")).toBeInTheDocument()
    expect(screen.getByText("Mobile body")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Inspect Run" }))
    expect(onOpenFullPage).toHaveBeenCalledTimes(1)
  })

  it("omits full-page button when onOpenFullPage is not supplied", () => {
    render(
      <WorkflowResponsivePanel open onOpenChange={vi.fn()} title="Simple Panel">
        <div>Body</div>
      </WorkflowResponsivePanel>
    )
    expect(screen.queryByRole("button", { name: "Open Studio" })).not.toBeInTheDocument()
  })
})
