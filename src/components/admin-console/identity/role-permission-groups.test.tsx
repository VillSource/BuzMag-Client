// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { PermissionResourceGroup } from "@/lib/identity/identity-api-parsers"
import { PermissionListContent } from "./role-permission-groups"

afterEach(() => {
  cleanup()
})

const groups: PermissionResourceGroup[] = [
  {
    resource: "Users",
    entries: [
      {
        name: "Permissions.Users.View",
        action: "View",
        description: "View users",
        isRoot: false,
        isBasic: true,
      },
      {
        name: "Permissions.Users.Edit",
        action: "Edit",
        description: "Edit users",
        isRoot: true,
        isBasic: false,
      },
    ],
  },
]

describe("PermissionListContent", () => {
  it("shows empty message when no groups match", () => {
    render(
      <PermissionListContent
        isLoading={false}
        groups={[]}
        selected={new Set()}
        isSaving={false}
        onToggleEntry={vi.fn()}
        onToggleGroup={vi.fn()}
      />
    )
    expect(screen.getByText("No matching permissions found.")).toBeInTheDocument()
  })

  it("toggles individual permission and entire group", async () => {
    const user = userEvent.setup()
    const onToggleEntry = vi.fn()
    const onToggleGroup = vi.fn()

    render(
      <PermissionListContent
        isLoading={false}
        groups={groups}
        selected={new Set(["Permissions.Users.View"])}
        isSaving={false}
        onToggleEntry={onToggleEntry}
        onToggleGroup={onToggleGroup}
      />
    )

    await user.click(screen.getByRole("button", { name: "Select all" }))
    expect(onToggleGroup).toHaveBeenCalledWith(
      ["Permissions.Users.View", "Permissions.Users.Edit"],
      true
    )

    await user.click(screen.getByText("Edit"))
    expect(onToggleEntry).toHaveBeenCalledWith("Permissions.Users.Edit", true)
  })
})
