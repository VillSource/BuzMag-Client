// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { AdminDeleteDialog } from "./admin-delete-dialog"

afterEach(() => {
  cleanup()
})

describe("AdminDeleteDialog", () => {
  it("renders target name, title, description, and calls onConfirm", async () => {
    const user = userEvent.setup()
    const onConfirm = vi.fn()
    const onOpenChange = vi.fn()

    render(
      <AdminDeleteDialog
        open
        title="Delete user"
        targetName="alice@example.com"
        description="will be permanently removed."
        isPending={false}
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />
    )

    expect(screen.getByRole("alertdialog")).toBeInTheDocument()
    expect(screen.getByText("Delete user")).toBeInTheDocument()
    expect(screen.getByText("alice@example.com")).toBeInTheDocument()
    expect(screen.getByText(/will be permanently removed\./)).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Delete" }))
    expect(onConfirm).toHaveBeenCalledTimes(1)
  })

  it("supports a custom confirmLabel", () => {
    render(
      <AdminDeleteDialog
        open
        title="Revoke session"
        targetName="Chrome on Windows"
        description="will be signed out."
        confirmLabel="Revoke"
        isPending={false}
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Revoke" })).toBeInTheDocument()
  })

  it("disables cancel and confirm actions and blocks escape close while pending", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onConfirm = vi.fn()

    render(
      <AdminDeleteDialog
        open
        title="Delete role"
        targetName="Auditor"
        description="cannot be recovered."
        isPending
        onOpenChange={onOpenChange}
        onConfirm={onConfirm}
      />
    )

    const cancelButton = screen.getByRole("button", { name: "Cancel" })
    const deleteButton = screen.getByRole("button", { name: /Delete/i })

    expect(cancelButton).toBeDisabled()
    expect(deleteButton).toBeDisabled()

    await user.keyboard("{Escape}")
    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it("closes via Cancel when not pending", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <AdminDeleteDialog
        open
        title="Delete group"
        targetName="Ops"
        description="will be deleted."
        isPending={false}
        onOpenChange={onOpenChange}
        onConfirm={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("does not render dialog content when closed", () => {
    render(
      <AdminDeleteDialog
        open={false}
        title="Hidden dialog"
        targetName="Target"
        description="should not be visible."
        isPending={false}
        onOpenChange={vi.fn()}
        onConfirm={vi.fn()}
      />
    )

    expect(screen.queryByRole("alertdialog")).not.toBeInTheDocument()
  })
})
