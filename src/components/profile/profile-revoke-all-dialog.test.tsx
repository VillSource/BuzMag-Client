// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { ProfileRevokeAllDialog } from "@/components/profile/profile-revoke-all-dialog"

afterEach(() => {
  cleanup()
})

describe("ProfileRevokeAllDialog", () => {
  it("renders nothing when closed", () => {
    render(
      <ProfileRevokeAllDialog
        open={false}
        onOpenChange={vi.fn()}
        isRevoking={false}
        onConfirm={vi.fn()}
      />
    )

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })

  it("calls onConfirm and closes when confirm action is clicked", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()

    render(
      <ProfileRevokeAllDialog
        open
        onOpenChange={onOpenChange}
        isRevoking={false}
        onConfirm={onConfirm}
      />
    )

    expect(screen.getByText("Revoke all other sessions?")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Revoke other sessions" }))

    expect(onConfirm).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("closes without calling onConfirm when Cancel is clicked", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()

    render(
      <ProfileRevokeAllDialog
        open
        onOpenChange={onOpenChange}
        isRevoking={false}
        onConfirm={onConfirm}
      />
    )

    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(onConfirm).not.toHaveBeenCalled()
    expect(onOpenChange).toHaveBeenCalledTimes(1)
    expect(onOpenChange.mock.calls[0]?.[0]).toBe(false)
  })

  it("disables confirm button and shows Revoking state while revoking", () => {
    render(<ProfileRevokeAllDialog open onOpenChange={vi.fn()} isRevoking onConfirm={vi.fn()} />)

    const confirmBtn = screen.getByRole("button", { name: "Revoking..." })
    expect(confirmBtn).toBeDisabled()
  })
})
