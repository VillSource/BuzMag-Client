// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { TenantInfo, UserProfile } from "@/adapters/types"
import {
  ProfilePreferencesCard,
  ProfileShortcutsCard,
  ProfileSummaryCard,
} from "@/components/shell/mobile-profile-sections"

afterEach(() => {
  cleanup()
})

const tenant: TenantInfo = {
  id: "acme",
  name: "Acme Corp",
  brandInitial: "A",
  authorizedModulesCount: 5,
}

const userProfile: UserProfile = {
  id: "u1",
  name: "Linus Torvalds",
  email: "linus@acme.test",
  initials: "LT",
  role: "Architect",
}

describe("mobile-profile-sections", () => {
  it("renders ProfileSummaryCard and triggers onManageWorkspace", async () => {
    const user = userEvent.setup()
    const onManageWorkspace = vi.fn()

    render(<ProfileSummaryCard user={userProfile} onManageWorkspace={onManageWorkspace} />)

    expect(screen.getByText("LT")).toBeInTheDocument()
    expect(screen.getByText("Linus Torvalds")).toBeInTheDocument()
    expect(screen.getByText("linus@acme.test")).toBeInTheDocument()
    expect(screen.getByText("Architect")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "My Profile" }))
    expect(onManageWorkspace).toHaveBeenCalledTimes(1)
  })

  it("renders ProfilePreferencesCard and toggles theme and notifications", async () => {
    const user = userEvent.setup()
    const onToggleTheme = vi.fn()
    const onOpenNotifications = vi.fn()

    const { rerender } = render(
      <ProfilePreferencesCard
        tenant={tenant}
        theme="light"
        unreadBadge="9+"
        onToggleTheme={onToggleTheme}
        onOpenNotifications={onOpenNotifications}
      />
    )

    expect(screen.getByText("Light appearance enabled")).toBeInTheDocument()
    expect(screen.getByText("9+")).toBeInTheDocument()
    expect(screen.getByText("5 modules")).toBeInTheDocument()

    await user.click(screen.getByRole("switch", { name: "Toggle dark mode" }))
    expect(onToggleTheme).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: /Notifications/i }))
    expect(onOpenNotifications).toHaveBeenCalledTimes(1)

    rerender(
      <ProfilePreferencesCard
        tenant={tenant}
        theme="dark"
        unreadBadge={null}
        onToggleTheme={onToggleTheme}
        onOpenNotifications={onOpenNotifications}
      />
    )
    expect(screen.getByText("Dark appearance enabled")).toBeInTheDocument()
    expect(screen.queryByText("9+")).not.toBeInTheDocument()
  })

  it("renders ProfileShortcutsCard and calls onNavigate with exact paths and onSignOut", async () => {
    const user = userEvent.setup()
    const onNavigate = vi.fn()
    const onSignOut = vi.fn()

    render(<ProfileShortcutsCard onNavigate={onNavigate} onSignOut={onSignOut} />)

    await user.click(screen.getByRole("button", { name: "Workspace Settings" }))
    expect(onNavigate).toHaveBeenCalledWith("/settings/workspace")

    await user.click(screen.getByRole("button", { name: "Roles & Security" }))
    expect(onNavigate).toHaveBeenCalledWith("/admin-console/roles")

    await user.click(screen.getByRole("button", { name: "Help & Support Desk" }))
    expect(onNavigate).toHaveBeenCalledWith("/support/queue")

    await user.click(screen.getByRole("button", { name: "Sign out" }))
    expect(onSignOut).toHaveBeenCalledTimes(1)
  })
})
