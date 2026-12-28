// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AdminResponsivePanel } from "./admin-responsive-panel"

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

describe("AdminResponsivePanel", () => {
  it("renders title, description, and children in desktop Sheet", () => {
    render(
      <AdminResponsivePanel
        open
        onOpenChange={vi.fn()}
        title="User Details"
        description="alice@example.com"
      >
        <div>Panel content</div>
      </AdminResponsivePanel>
    )

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("User Details")).toBeInTheDocument()
    expect(screen.getByText("alice@example.com")).toBeInTheDocument()
    expect(screen.getByText("Panel content")).toBeInTheDocument()
  })

  it("renders title, description, and children in mobile Drawer", () => {
    mockUseIsMobile.mockReturnValue(true)

    render(
      <AdminResponsivePanel
        open
        onOpenChange={vi.fn()}
        title="Session Details"
        description="Safari on iOS"
      >
        <div>Mobile panel content</div>
      </AdminResponsivePanel>
    )

    expect(screen.getByText("Session Details")).toBeInTheDocument()
    expect(screen.getByText("Safari on iOS")).toBeInTheDocument()
    expect(screen.getByText("Mobile panel content")).toBeInTheDocument()
  })

  it("does not render content when closed", () => {
    render(
      <AdminResponsivePanel open={false} onOpenChange={vi.fn()} title="Hidden Panel">
        <div>Hidden content</div>
      </AdminResponsivePanel>
    )

    expect(screen.queryByText("Hidden Panel")).not.toBeInTheDocument()
    expect(screen.queryByText("Hidden content")).not.toBeInTheDocument()
  })
})
