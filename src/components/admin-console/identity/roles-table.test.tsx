// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { IdentityRole } from "@/lib/identity/identity-api-parsers"
import { RolesTable } from "./roles-table"

const mockUseIsMobile = vi.fn(() => false)
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => mockUseIsMobile() }))

beforeEach(() => {
  mockUseIsMobile.mockReturnValue(false)
})

afterEach(() => {
  cleanup()
})

const role: IdentityRole = {
  id: "r1",
  name: "Auditor",
  description: "Audit logs",
  permissions: ["a", "b"],
}

describe("RolesTable", () => {
  it("renders desktop table and opens permissions on row click", async () => {
    const user = userEvent.setup()
    const onManagePermissions = vi.fn()

    render(
      <RolesTable
        roles={[role]}
        onManagePermissions={onManagePermissions}
        onEditRole={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )

    expect(screen.getByText("2 permissions")).toBeInTheDocument()
    await user.click(screen.getByText("Auditor"))
    expect(onManagePermissions).toHaveBeenCalledWith(role)
  })

  it("renders mobile drawer actions and invokes delete", async () => {
    const user = userEvent.setup()
    const onRequestDelete = vi.fn()
    mockUseIsMobile.mockReturnValue(true)

    render(
      <RolesTable
        roles={[role]}
        onManagePermissions={vi.fn()}
        onEditRole={vi.fn()}
        onRequestDelete={onRequestDelete}
      />
    )

    await user.click(screen.getByRole("button", { name: "Actions for Auditor" }))
    await user.click(screen.getByRole("button", { name: "Delete role" }))
    expect(onRequestDelete).toHaveBeenCalledWith(role)
  })
})
