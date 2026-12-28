// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"
import { RolePermissionsPanel } from "./role-permissions-panel"

const mockUseDetail = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-identity-roles", () => ({
  useRolePermissionsDetail: (id: string) => mockUseDetail(id),
}))

const role: IdentityRole = {
  id: "r1",
  name: "Editor",
  description: "Can edit",
  permissions: ["Permissions.Posts.View"],
}

beforeEach(() => {
  mockUseDetail.mockReturnValue({
    role,
    catalog: [
      {
        name: "Permissions.Posts.View",
        description: "View posts",
        resource: "Posts",
        action: "View",
        isRoot: false,
        isBasic: true,
      },
      {
        name: "Permissions.Posts.Edit",
        description: "Edit posts",
        resource: "Posts",
        action: "Edit",
        isRoot: false,
        isBasic: false,
      },
    ],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("RolePermissionsPanel", () => {
  it("tracks dirty permission draft, supports Reset, and saves changes", async () => {
    const user = userEvent.setup()
    const onSavePermissions = vi.fn().mockResolvedValue(undefined)

    render(
      <RolePermissionsPanel
        role={role}
        isSaving={false}
        onOpenChange={vi.fn()}
        onSavePermissions={onSavePermissions}
      />
    )

    expect(screen.getByRole("button", { name: "Save permissions" })).toBeDisabled()

    await user.click(screen.getByText("Edit"))
    expect(screen.getByText("2 selected · unsaved")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Reset" }))
    expect(screen.getByText("1 selected")).toBeInTheDocument()

    await user.click(screen.getByText("Edit"))
    await user.click(screen.getByRole("button", { name: "Save permissions" }))
    expect(onSavePermissions).toHaveBeenCalledWith("r1", [
      "Permissions.Posts.View",
      "Permissions.Posts.Edit",
    ])
  })
})
