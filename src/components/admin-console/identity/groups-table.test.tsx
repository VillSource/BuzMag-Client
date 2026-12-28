// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { IdentityGroup } from "@/lib/identity/identity-api-parsers"
import { GroupsTable } from "./groups-table"

const mockUseIsMobile = vi.fn(() => false)

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

beforeEach(() => {
  mockUseIsMobile.mockReturnValue(false)
})

afterEach(() => {
  cleanup()
})

const group: IdentityGroup = {
  id: "g1",
  name: "Finance",
  description: "Accounting",
  isDefault: false,
  isSystemGroup: false,
  roleIds: ["r1", "r2", "r3", "r4"],
  roleNames: ["Admin", "Auditor", "Viewer", "Editor"],
  memberCount: 5,
}

describe("GroupsTable", () => {
  it("renders role overflow badge +1 and calls onSelectGroup on row click", async () => {
    const user = userEvent.setup()
    const onSelectGroup = vi.fn()

    render(
      <GroupsTable
        groups={[group]}
        onSelectGroup={onSelectGroup}
        onEditGroup={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )

    expect(screen.getByText("+1")).toBeInTheDocument()
    expect(screen.getByText("5 members")).toBeInTheDocument()
    await user.click(screen.getByText("Finance"))
    expect(onSelectGroup).toHaveBeenCalledWith(group)
  })

  it("renders mobile list view when on mobile viewport", () => {
    mockUseIsMobile.mockReturnValue(true)
    render(
      <GroupsTable
        groups={[group]}
        onSelectGroup={vi.fn()}
        onEditGroup={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )
    expect(screen.getByRole("button", { name: "Actions for Finance" })).toBeInTheDocument()
  })
})
