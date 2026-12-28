// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import { UserGroupsTab, UserRolesTab } from "./user-detail-tabs"

afterEach(() => {
  cleanup()
})

describe("UserRolesTab", () => {
  it("tracks dirty role changes, supports Reset, and saves updated roles", async () => {
    const user = userEvent.setup()
    const onSaveRoles = vi.fn().mockResolvedValue(undefined)

    render(
      <UserRolesTab
        userId="u1"
        roles={[{ roleId: "r1", roleName: "Admin", description: "Full access", enabled: false }]}
        isLoading={false}
        isError={false}
        isSaving={false}
        onRetry={vi.fn()}
        onSaveRoles={onSaveRoles}
      />
    )

    expect(screen.getByRole("button", { name: "Save roles" })).toBeDisabled()

    await user.click(screen.getByText("Admin"))
    expect(screen.getByText("Unsaved changes")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Reset" }))
    expect(screen.getByText("Up to date")).toBeInTheDocument()

    await user.click(screen.getByText("Admin"))
    await user.click(screen.getByRole("button", { name: "Save roles" }))
    expect(onSaveRoles).toHaveBeenCalledWith("u1", [
      { roleId: "r1", roleName: "Admin", description: "Full access", enabled: true },
    ])
  })
})

describe("UserGroupsTab", () => {
  it("shows empty message when user has no groups", () => {
    render(<UserGroupsTab groups={[]} isLoading={false} isError={false} onRetry={vi.fn()} />)
    expect(screen.getByText("This user is not a member of any group.")).toBeInTheDocument()
  })
})
