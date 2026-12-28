// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"
import { RoleFormModal } from "./role-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

afterEach(() => {
  cleanup()
})

const role: IdentityRole = {
  id: "r1",
  name: "Auditor",
  description: "Read only",
  permissions: [],
}

describe("RoleFormModal", () => {
  it("blocks whitespace-only name and submits trimmed create payload", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <RoleFormModal
        open
        editingRole={null}
        isPending={false}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />
    )

    await user.type(screen.getByLabelText("Role name"), "   ")
    await user.click(screen.getByRole("button", { name: "Create role" }))
    expect(screen.getByText("Role name is required.")).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Role name"))
    await user.type(screen.getByLabelText("Role name"), " Manager ")
    await user.click(screen.getByRole("button", { name: "Create role" }))

    expect(onSubmit).toHaveBeenCalledWith({
      id: undefined,
      name: "Manager",
      description: null,
    })
  })

  it("includes existing role id when editing", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <RoleFormModal
        open
        editingRole={role}
        isPending={false}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />
    )

    await user.click(screen.getByRole("button", { name: "Save changes" }))
    expect(onSubmit).toHaveBeenCalledWith({
      id: "r1",
      name: "Auditor",
      description: "Read only",
    })
  })
})
