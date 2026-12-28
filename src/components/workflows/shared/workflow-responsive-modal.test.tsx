// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { WorkflowResponsiveModal } from "./workflow-responsive-modal"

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

describe("WorkflowResponsiveModal", () => {
  it("renders Dialog on desktop with title, description, body, and footer", () => {
    render(
      <WorkflowResponsiveModal
        open
        onOpenChange={vi.fn()}
        title="Create Blueprint"
        description="Fill out the details"
        footer={<button type="button">Save</button>}
      >
        <div>Modal Body</div>
      </WorkflowResponsiveModal>
    )
    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("Create Blueprint")).toBeInTheDocument()
    expect(screen.getByText("Fill out the details")).toBeInTheDocument()
    expect(screen.getByText("Modal Body")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument()
  })

  it("renders Drawer on mobile with title, description, body, and footer", () => {
    mockUseIsMobile.mockReturnValue(true)
    render(
      <WorkflowResponsiveModal
        open
        onOpenChange={vi.fn()}
        title="Mobile Modal"
        description="Swipe down to close"
        footer={<button type="button">Done</button>}
      >
        <div>Drawer Body</div>
      </WorkflowResponsiveModal>
    )
    expect(screen.getByText("Mobile Modal")).toBeInTheDocument()
    expect(screen.getByText("Swipe down to close")).toBeInTheDocument()
    expect(screen.getByText("Drawer Body")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Done" })).toBeInTheDocument()
  })

  it("does not render content when closed", () => {
    render(
      <WorkflowResponsiveModal open={false} onOpenChange={vi.fn()} title="Hidden">
        <div>Secret</div>
      </WorkflowResponsiveModal>
    )
    expect(screen.queryByText("Secret")).not.toBeInTheDocument()
  })

  it("calls onOpenChange(false) when desktop dialog close button is clicked", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    render(
      <WorkflowResponsiveModal open onOpenChange={onOpenChange} title="Closable">
        <div>Content</div>
      </WorkflowResponsiveModal>
    )
    await user.click(screen.getByRole("button", { name: /close/i }))
    expect(onOpenChange).toHaveBeenCalledWith(false, expect.anything())
  })
})
