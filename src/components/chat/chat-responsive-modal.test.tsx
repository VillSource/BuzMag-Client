// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatResponsiveModal } from "@/components/chat/chat-responsive-modal"

const useIsMobileMock = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => useIsMobileMock(),
}))

describe("ChatResponsiveModal", () => {
  afterEach(() => {
    cleanup()
    useIsMobileMock.mockReset()
    useIsMobileMock.mockReturnValue(false)
  })

  it("renders a Dialog with title, description, body, and footer on desktop", () => {
    render(
      <ChatResponsiveModal
        open
        onOpenChange={vi.fn()}
        title="Create channel"
        description="Start a new topic"
        footer={<button type="button">Save</button>}
      >
        <p>Modal body content</p>
      </ChatResponsiveModal>
    )

    expect(screen.getByRole("dialog", { name: "Create channel" })).toBeInTheDocument()
    expect(screen.getByText("Start a new topic")).toBeInTheDocument()
    expect(screen.getByText("Modal body content")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument()
  })

  it("renders a bottom Drawer on mobile with swipe handle", () => {
    useIsMobileMock.mockReturnValue(true)

    render(
      <ChatResponsiveModal
        open
        onOpenChange={vi.fn()}
        title="Mobile modal"
        description="Swipe down to close"
        footer={<button type="button">Confirm</button>}
      >
        <p>Mobile body</p>
      </ChatResponsiveModal>
    )

    expect(screen.getByRole("dialog", { name: "Mobile modal" })).toBeInTheDocument()
    expect(screen.getByText("Swipe down to close")).toBeInTheDocument()
    expect(screen.getByText("Mobile body")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Confirm" })).toBeInTheDocument()
    expect(document.querySelector('[data-slot="drawer-content"]')).toBeInTheDocument()
  })

  it("does not render content when closed", () => {
    render(
      <ChatResponsiveModal open={false} onOpenChange={vi.fn()} title="Hidden modal">
        <p>Should not appear</p>
      </ChatResponsiveModal>
    )

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(screen.queryByText("Should not appear")).not.toBeInTheDocument()
  })

  it("omits description and footer when not provided", () => {
    render(
      <ChatResponsiveModal open onOpenChange={vi.fn()} title="Minimal modal">
        <p>Only body</p>
      </ChatResponsiveModal>
    )

    expect(screen.getByText("Only body")).toBeInTheDocument()
    expect(document.querySelector('[data-slot="dialog-description"]')).not.toBeInTheDocument()
    expect(document.querySelector('[data-slot="dialog-footer"]')).not.toBeInTheDocument()
  })

  it("calls onOpenChange(false) when pressing Escape on desktop", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <ChatResponsiveModal open onOpenChange={onOpenChange} title="Closable">
        <p>Body</p>
      </ChatResponsiveModal>
    )

    await user.keyboard("{Escape}")
    expect(onOpenChange).toHaveBeenCalled()
    expect(onOpenChange.mock.calls[0][0]).toBe(false)
  })
})
