// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { AdminPageHeader } from "./admin-page-header"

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

describe("AdminPageHeader", () => {
  it("renders title, description, count badge including 0, and action on desktop", () => {
    render(
      <AdminPageHeader
        title="Users"
        description="Manage directory accounts."
        count={0}
        action={<button type="button">Add user</button>}
      />
    )

    expect(screen.getByRole("heading", { name: "Users" })).toBeInTheDocument()
    expect(screen.getByText("Manage directory accounts.")).toBeInTheDocument()
    expect(screen.getByText("0")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Add user" })).toBeInTheDocument()
  })

  it("omits count badge when count is undefined", () => {
    render(<AdminPageHeader title="Time Zones" description="System time zone catalog." />)

    expect(screen.getByRole("heading", { name: "Time Zones" })).toBeInTheDocument()
    expect(screen.queryByText("0")).not.toBeInTheDocument()
  })

  it("renders nothing on mobile viewports", () => {
    mockUseIsMobile.mockReturnValue(true)

    const { container } = render(
      <AdminPageHeader title="Users" description="Manage directory accounts." count={12} />
    )

    expect(container).toBeEmptyDOMElement()
  })
})
