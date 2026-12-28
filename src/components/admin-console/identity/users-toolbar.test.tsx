// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { UsersToolbar } from "./users-toolbar"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

beforeEach(() => {
  mockUseIsMobile.mockReturnValue(false)
})

afterEach(() => {
  cleanup()
})

const roles = [{ id: "r-admin-uuid", name: "Administrator", description: null, permissions: [] }]

describe("UsersToolbar", () => {
  it("shows readable filter labels instead of raw value 'all' on desktop", () => {
    render(
      <UsersToolbar
        search=""
        statusFilter="all"
        emailFilter="all"
        roleId="all"
        roles={roles}
        onSearchChange={vi.fn()}
        onStatusChange={vi.fn()}
        onEmailChange={vi.fn()}
        onRoleChange={vi.fn()}
        onResetFilters={vi.fn()}
        onOpenCreate={vi.fn()}
      />
    )

    const comboboxes = screen.getAllByRole("combobox")
    expect(comboboxes[0]).toHaveTextContent("All status")
    expect(comboboxes[1]).toHaveTextContent("All email")
    expect(comboboxes[2]).toHaveTextContent("All roles")
  })

  it("shows Clear button when filtered and opens mobile filter drawer", async () => {
    const user = userEvent.setup()
    const onResetFilters = vi.fn()
    render(
      <UsersToolbar
        search=""
        statusFilter="active"
        emailFilter="all"
        roleId="all"
        roles={roles}
        onSearchChange={vi.fn()}
        onStatusChange={vi.fn()}
        onEmailChange={vi.fn()}
        onRoleChange={vi.fn()}
        onResetFilters={onResetFilters}
        onOpenCreate={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Clear" }))
    expect(onResetFilters).toHaveBeenCalledTimes(1)

    cleanup()
    mockUseIsMobile.mockReturnValue(true)
    render(
      <UsersToolbar
        search=""
        statusFilter="active"
        emailFilter="verified"
        roleId="all"
        roles={roles}
        onSearchChange={vi.fn()}
        onStatusChange={vi.fn()}
        onEmailChange={vi.fn()}
        onRoleChange={vi.fn()}
        onResetFilters={vi.fn()}
        onOpenCreate={vi.fn()}
      />
    )

    expect(screen.getByText("2")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Filter users" }))
    expect(screen.getByText("Filter users")).toBeInTheDocument()
  })
})
