// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { UserCreateModal } from "./user-create-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

afterEach(() => {
  cleanup()
})

describe("UserCreateModal", () => {
  it("validates required names, email, password length, and mismatch", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(<UserCreateModal open isPending={false} onOpenChange={vi.fn()} onSubmit={onSubmit} />)

    await user.click(screen.getByRole("button", { name: "Create user" }))
    expect(screen.getByText("First name and last name are required.")).toBeInTheDocument()

    await user.type(screen.getByLabelText("First name"), "Alex")
    await user.type(screen.getByLabelText("Last name"), "Morgan")
    await user.type(screen.getByLabelText("Username"), "alex")
    await user.type(screen.getByLabelText("Email"), "not-an-email")
    await user.type(screen.getByLabelText("Password"), "12345")
    await user.type(screen.getByLabelText("Confirm password"), "12345")
    await user.click(screen.getByRole("button", { name: "Create user" }))
    expect(onSubmit).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Email"))
    await user.type(screen.getByLabelText("Email"), "alex@example.com")
    await user.click(screen.getByRole("button", { name: "Create user" }))
    expect(screen.getByText("Password must be at least 6 characters.")).toBeInTheDocument()

    await user.clear(screen.getByLabelText("Password"))
    await user.type(screen.getByLabelText("Password"), "secret123")
    await user.clear(screen.getByLabelText("Confirm password"))
    await user.type(screen.getByLabelText("Confirm password"), "secret456")
    await user.click(screen.getByRole("button", { name: "Create user" }))
    expect(screen.getByText("Passwords do not match.")).toBeInTheDocument()

    await user.clear(screen.getByLabelText("Confirm password"))
    await user.type(screen.getByLabelText("Confirm password"), "secret123")
    await user.click(screen.getByRole("button", { name: "Create user" }))

    expect(onSubmit).toHaveBeenCalledWith({
      firstName: "Alex",
      lastName: "Morgan",
      userName: "alex",
      email: "alex@example.com",
      phoneNumber: null,
      password: "secret123",
      confirmPassword: "secret123",
    })
  })

  it("toggles password visibility via accessible button", async () => {
    const user = userEvent.setup()
    render(<UserCreateModal open isPending={false} onOpenChange={vi.fn()} onSubmit={vi.fn()} />)

    const passwordInput = screen.getByLabelText("Password")
    expect(passwordInput).toHaveAttribute("type", "password")

    await user.click(screen.getByRole("button", { name: "Show password" }))
    expect(passwordInput).toHaveAttribute("type", "text")
  })
})
