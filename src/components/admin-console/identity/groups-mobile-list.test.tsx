// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { IdentityGroup } from "@/lib/identity/identity-api-parsers"
import { GroupsMobileList } from "./groups-mobile-list"

afterEach(() => {
  cleanup()
})

const systemGroup: IdentityGroup = {
  id: "g-sys",
  name: "System Admins",
  description: null,
  isDefault: true,
  isSystemGroup: true,
  roleIds: [],
  roleNames: [],
  memberCount: 2,
}

const customGroup: IdentityGroup = {
  id: "g-custom",
  name: "QA",
  description: "Testing team",
  isDefault: false,
  isSystemGroup: false,
  roleIds: [],
  roleNames: [],
  memberCount: 0,
}

describe("GroupsMobileList", () => {
  it("hides Delete group for system groups and shows it for custom groups", async () => {
    const user = userEvent.setup()
    const onRequestDelete = vi.fn()

    render(
      <GroupsMobileList
        groups={[systemGroup, customGroup]}
        onSelectGroup={vi.fn()}
        onEditGroup={vi.fn()}
        onRequestDelete={onRequestDelete}
      />
    )

    expect(screen.getByText("0")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Actions for System Admins" }))
    expect(screen.queryByRole("button", { name: "Delete group" })).not.toBeInTheDocument()
    await user.keyboard("{Escape}")

    await user.click(screen.getByRole("button", { name: "Actions for QA" }))
    await user.click(screen.getByRole("button", { name: "Delete group" }))
    expect(onRequestDelete).toHaveBeenCalledWith(customGroup)
  })
})
