// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { IdentityUser } from "@/lib/identity/identity-api-parsers"
import { UsersTable } from "./users-table"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

beforeEach(() => {
  mockUseIsMobile.mockReturnValue(false)
})

afterEach(() => {
  cleanup()
})

const userItem: IdentityUser = {
  id: "u1",
  firstName: "Alice",
  lastName: "Smith",
  fullName: "Alice Smith",
  userName: "alice",
  email: "alice@example.com",
  phoneNumber: null,
  isActive: true,
  emailConfirmed: true,
  twoFactorEnabled: true,
  imageUrl: null,
  initials: "AS",
}

describe("UsersTable", () => {
  it("renders desktop table and calls onSelectUser on row click", async () => {
    const user = userEvent.setup()
    const onSelectUser = vi.fn()

    render(
      <UsersTable
        users={[userItem]}
        onSelectUser={onSelectUser}
        onToggleStatus={vi.fn()}
        onConfirmEmail={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )

    expect(screen.getByText("Enabled")).toBeInTheDocument()
    await user.click(screen.getByText("Alice Smith"))
    expect(onSelectUser).toHaveBeenCalledWith(userItem)
  })

  it("renders mobile list view on mobile viewport", () => {
    mockUseIsMobile.mockReturnValue(true)
    render(
      <UsersTable
        users={[userItem]}
        onSelectUser={vi.fn()}
        onToggleStatus={vi.fn()}
        onConfirmEmail={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )
    expect(screen.getByRole("button", { name: "Actions for Alice Smith" })).toBeInTheDocument()
  })
})
