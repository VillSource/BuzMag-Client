// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { IdentityUser } from "@/lib/identity/identity-api-parsers"
import { UsersMobileList } from "./users-mobile-list"

afterEach(() => {
  cleanup()
})

const unverifiedUser: IdentityUser = {
  id: "u1",
  firstName: "Bob",
  lastName: "Lee",
  fullName: "Bob Lee",
  userName: "bob",
  email: "bob@example.com",
  phoneNumber: null,
  isActive: true,
  emailConfirmed: false,
  twoFactorEnabled: false,
  imageUrl: null,
  initials: "BL",
}

describe("UsersMobileList", () => {
  it("opens action drawer and invokes confirm email and delete actions", async () => {
    const user = userEvent.setup()
    const onConfirmEmail = vi.fn()
    const onRequestDelete = vi.fn()

    render(
      <UsersMobileList
        users={[unverifiedUser]}
        onSelectUser={vi.fn()}
        onToggleStatus={vi.fn()}
        onConfirmEmail={onConfirmEmail}
        onRequestDelete={onRequestDelete}
      />
    )

    expect(screen.getByText("Unverified")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Actions for Bob Lee" }))
    await user.click(screen.getByRole("button", { name: "Confirm email" }))
    expect(onConfirmEmail).toHaveBeenCalledWith("u1")

    await user.click(screen.getByRole("button", { name: "Actions for Bob Lee" }))
    await user.click(screen.getByRole("button", { name: "Delete user" }))
    expect(onRequestDelete).toHaveBeenCalledWith(unverifiedUser)
  })
})
