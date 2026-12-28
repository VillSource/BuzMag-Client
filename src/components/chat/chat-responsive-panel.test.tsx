// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ChatResponsivePanel } from "@/components/chat/chat-responsive-panel"

const useIsMobileMock = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({
  useIsMobile: () => useIsMobileMock(),
}))

describe("ChatResponsivePanel", () => {
  afterEach(() => {
    cleanup()
    useIsMobileMock.mockReset()
    useIsMobileMock.mockReturnValue(false)
  })

  it("renders a Sheet on desktop with title, description, and body", () => {
    render(
      <ChatResponsivePanel
        open
        onOpenChange={vi.fn()}
        title="Pinned messages"
        description="Important items"
      >
        <p>Panel body</p>
      </ChatResponsivePanel>
    )

    expect(screen.getByRole("dialog", { name: "Pinned messages" })).toBeInTheDocument()
    expect(screen.getByText("Important items")).toBeInTheDocument()
    expect(screen.getByText("Panel body")).toBeInTheDocument()
    expect(document.querySelector('[data-slot="sheet-content"]')).toBeInTheDocument()
  })

  it("renders a Drawer on mobile", () => {
    useIsMobileMock.mockReturnValue(true)

    render(
      <ChatResponsivePanel
        open
        onOpenChange={vi.fn()}
        title="Channel details"
        description="Members and settings"
      >
        <p>Mobile details</p>
      </ChatResponsivePanel>
    )

    expect(screen.getByRole("dialog", { name: "Channel details" })).toBeInTheDocument()
    expect(screen.getByText("Members and settings")).toBeInTheDocument()
    expect(screen.getByText("Mobile details")).toBeInTheDocument()
    expect(document.querySelector('[data-slot="drawer-content"]')).toBeInTheDocument()
  })

  it("renders nothing when closed", () => {
    render(
      <ChatResponsivePanel open={false} onOpenChange={vi.fn()} title="Closed panel">
        <p>Hidden</p>
      </ChatResponsivePanel>
    )

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
    expect(screen.queryByText("Hidden")).not.toBeInTheDocument()
  })

  it("calls onOpenChange(false) when Escape is pressed", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <ChatResponsivePanel open onOpenChange={onOpenChange} title="Closable panel">
        <p>Content</p>
      </ChatResponsivePanel>
    )

    await user.keyboard("{Escape}")
    expect(onOpenChange).toHaveBeenCalled()
    expect(onOpenChange.mock.calls[0][0]).toBe(false)
  })
})
