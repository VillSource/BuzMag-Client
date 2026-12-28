// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { TenantInfo, UserProfile } from "@/adapters/types"
import { MobileProfileDrawer } from "@/components/shell/mobile-profile-drawer"
import { createQueryWrapper } from "@/test/utils"

const markNavigatingAwayMock = vi.fn()

vi.mock("@/hooks/use-mobile-back-gesture", () => ({
  useMobileBackGesture: () => ({
    markNavigatingAway: markNavigatingAwayMock,
  }),
}))

const tenant: TenantInfo = {
  id: "acme",
  name: "Acme Corp",
  brandInitial: "A",
  authorizedModulesCount: 4,
}

const userProfile: UserProfile = {
  id: "u1",
  name: "Margaret Hamilton",
  email: "margaret@acme.test",
  initials: "MH",
  role: "Director",
}

beforeEach(() => {
  markNavigatingAwayMock.mockReset()
})

afterEach(() => {
  cleanup()
})

describe("MobileProfileDrawer", () => {
  it("renders user profile, unread badge, and handles close button", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <MobileProfileDrawer
        open={true}
        onOpenChange={onOpenChange}
        tenant={tenant}
        user={userProfile}
        theme="light"
        unreadNotificationsCount={12}
        onToggleTheme={vi.fn()}
        onOpenNotifications={vi.fn()}
        onNavigateToPath={vi.fn()}
        onSignOut={vi.fn()}
      />,
      { wrapper: createQueryWrapper() }
    )

    expect(screen.getByText("Margaret Hamilton")).toBeInTheDocument()
    expect(screen.getByText("9+")).toBeInTheDocument()
    expect(screen.getByText("Acme Corp · Authorized Shell Access")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Close account drawer" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("closes drawer and calls callbacks on profile navigation, notifications, and sign out", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onOpenNotifications = vi.fn()
    const onNavigateToPath = vi.fn()
    const onSignOut = vi.fn()

    render(
      <MobileProfileDrawer
        open={true}
        onOpenChange={onOpenChange}
        tenant={tenant}
        user={userProfile}
        theme="dark"
        unreadNotificationsCount={0}
        onToggleTheme={vi.fn()}
        onOpenNotifications={onOpenNotifications}
        onNavigateToPath={onNavigateToPath}
        onSignOut={onSignOut}
      />,
      { wrapper: createQueryWrapper() }
    )

    await user.click(screen.getByRole("button", { name: "My Profile" }))
    expect(markNavigatingAwayMock).toHaveBeenCalledTimes(1)
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onNavigateToPath).toHaveBeenCalledWith("/profile")

    await user.click(screen.getByRole("button", { name: /Notifications/i }))
    expect(onOpenNotifications).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Sign out" }))
    expect(onSignOut).toHaveBeenCalledTimes(1)
  })
})
