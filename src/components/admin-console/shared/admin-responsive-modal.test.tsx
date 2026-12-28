// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AdminResponsiveModal } from "./admin-responsive-modal"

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

describe("AdminResponsiveModal", () => {
  it("renders title, description, body, and footer in desktop Dialog", () => {
    render(
      <AdminResponsiveModal
        open
        onOpenChange={vi.fn()}
        title="Create Role"
        description="Define role metadata"
        footer={<button type="button">Save</button>}
      >
        <div>Role form body</div>
      </AdminResponsiveModal>
    )

    expect(screen.getByRole("dialog")).toBeInTheDocument()
    expect(screen.getByText("Create Role")).toBeInTheDocument()
    expect(screen.getByText("Define role metadata")).toBeInTheDocument()
    expect(screen.getByText("Role form body")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Save" })).toBeInTheDocument()
  })

  it("renders title, description, body, and footer in mobile Drawer", () => {
    mockUseIsMobile.mockReturnValue(true)

    render(
      <AdminResponsiveModal
        open
        onOpenChange={vi.fn()}
        title="Edit Group"
        description="Update group details"
        footer={<button type="button">Update</button>}
      >
        <div>Group form body</div>
      </AdminResponsiveModal>
    )

    expect(screen.getByText("Edit Group")).toBeInTheDocument()
    expect(screen.getByText("Update group details")).toBeInTheDocument()
    expect(screen.getByText("Group form body")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Update" })).toBeInTheDocument()
  })

  it("does not render content when closed", () => {
    render(
      <AdminResponsiveModal open={false} onOpenChange={vi.fn()} title="Hidden Modal">
        <div>Secret body</div>
      </AdminResponsiveModal>
    )

    expect(screen.queryByText("Hidden Modal")).not.toBeInTheDocument()
    expect(screen.queryByText("Secret body")).not.toBeInTheDocument()
  })
})
