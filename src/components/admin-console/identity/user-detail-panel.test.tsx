// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { IdentityUser } from "@/lib/identity/identity-api-parsers"
import { UserDetailPanel } from "./user-detail-panel"

const mockUseDetails = vi.fn()

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => false }))
vi.mock("@/hooks/use-identity-users", () => ({
  useIdentityUserDetailQueries: (id: string | null) => mockUseDetails(id),
}))

const userItem: IdentityUser = {
  id: "u1",
  firstName: "Alice",
  lastName: "Smith",
  fullName: "Alice Smith",
  userName: "alice",
  email: "alice@example.com",
  phoneNumber: "+66123456",
  isActive: true,
  emailConfirmed: false,
  twoFactorEnabled: true,
  imageUrl: null,
  initials: "AS",
}

beforeEach(() => {
  mockUseDetails.mockReturnValue({
    roles: [{ roleId: "r1", roleName: "Admin", description: "Admin role", enabled: true }],
    groups: [
      {
        id: "g1",
        name: "Ops",
        description: "Operations",
        isDefault: false,
        isSystemGroup: false,
        roleIds: [],
        roleNames: ["Admin"],
        memberCount: 1,
      },
    ],
    isLoadingRoles: false,
    isRolesError: false,
    refetchRoles: vi.fn(),
    isLoadingGroups: false,
    isGroupsError: false,
    refetchGroups: vi.fn(),
  })
})

afterEach(() => {
  cleanup()
})

describe("UserDetailPanel", () => {
  it("renders badges, confirm email action for unverified user, and switches to Groups tab", async () => {
    const user = userEvent.setup()
    const onConfirmEmail = vi.fn()
    const onToggleStatus = vi.fn()

    render(
      <UserDetailPanel
        user={userItem}
        isTogglingStatus={false}
        isConfirmingEmail={false}
        isAssigningRoles={false}
        onOpenChange={vi.fn()}
        onToggleStatus={onToggleStatus}
        onConfirmEmail={onConfirmEmail}
        onSaveRoles={vi.fn()}
        onRequestDelete={vi.fn()}
      />
    )

    expect(screen.getByText("Unverified")).toBeInTheDocument()
    expect(screen.getByText("2FA")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Confirm email" }))
    expect(onConfirmEmail).toHaveBeenCalledWith("u1")

    await user.click(screen.getByRole("button", { name: "Deactivate" }))
    expect(onToggleStatus).toHaveBeenCalledWith(userItem)

    await user.click(screen.getByRole("tab", { name: "Groups (1)" }))
    expect(screen.getByText("Ops")).toBeInTheDocument()
  })
})
