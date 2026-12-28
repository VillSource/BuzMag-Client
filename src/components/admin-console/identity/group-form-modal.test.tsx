// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { IdentityGroup, IdentityRole } from "@/lib/identity/identity-api-parsers"
import { GroupFormModal } from "./group-form-modal"

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))

afterEach(() => {
  cleanup()
})

const roles: IdentityRole[] = [
  { id: "r1", name: "Admin", description: null, permissions: [] },
  { id: "r2", name: "Viewer", description: null, permissions: [] },
]

const existing: IdentityGroup = {
  id: "g1",
  name: "Ops",
  description: "Operations team",
  isDefault: true,
  isSystemGroup: false,
  roleIds: ["r1"],
  roleNames: ["Admin"],
  memberCount: 3,
}

describe("GroupFormModal", () => {
  it("blocks whitespace-only name and creates group with selected roles", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <GroupFormModal
        open
        editingGroup={null}
        roles={roles}
        isPending={false}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />
    )

    await user.type(screen.getByLabelText("Group name"), "   ")
    await user.click(screen.getByRole("button", { name: "Create group" }))
    expect(screen.getByText("Group name is required.")).toBeInTheDocument()
    expect(onSubmit).not.toHaveBeenCalled()

    await user.clear(screen.getByLabelText("Group name"))
    await user.type(screen.getByLabelText("Group name"), "Engineering")
    await user.click(screen.getByText("Viewer"))
    await user.click(screen.getByRole("button", { name: "Create group" }))

    expect(onSubmit).toHaveBeenCalledWith({
      name: "Engineering",
      description: null,
      isDefault: false,
      roleIds: ["r2"],
    })
  })

  it("pre-fills edit group state and submits updates", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    render(
      <GroupFormModal
        open
        editingGroup={existing}
        roles={roles}
        isPending={false}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
      />
    )

    expect(screen.getByDisplayValue("Ops")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Save changes" }))
    expect(onSubmit).toHaveBeenCalledWith({
      name: "Ops",
      description: "Operations team",
      isDefault: true,
      roleIds: ["r1"],
    })
  })
})
