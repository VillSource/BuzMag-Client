// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ShellBootstrapData } from "@/adapters/types"
import { AppShellOverlays } from "@/components/shell/app-shell-overlays"
import { createQueryWrapper } from "@/test/utils"

vi.mock("@/hooks/use-mobile-back-gesture", () => ({
  useMobileBackGesture: () => ({
    markNavigatingAway: vi.fn(),
  }),
}))

afterEach(() => {
  cleanup()
})

const bootstrap: ShellBootstrapData = {
  tenant: {
    id: "acme",
    name: "Acme Corp",
    brandInitial: "A",
    authorizedModulesCount: 7,
  },
  user: {
    id: "u1",
    name: "Ada Lovelace",
    email: "ada@acme.test",
    initials: "AL",
    role: "Admin",
  },
  defaultModuleId: "crm",
  modules: [],
  quickActions: [],
}

describe("AppShellOverlays", () => {
  it("renders MobileProfileDrawer only on mobile and AppSplashScreen only when mounted", () => {
    const { rerender } = render(
      <AppShellOverlays
        isMobile={false}
        bootstrap={bootstrap}
        theme="light"
        notifications={[]}
        unreadNotificationsCount={0}
        isNotificationsOpen={false}
        isMobileProfileOpen={true}
        isCommandOpen={false}
        splash={{
          mounted: false,
          visible: false,
          progress: 0,
          statusText: "Idle",
        }}
        onNotificationsOpenChange={vi.fn()}
        onMobileProfileOpenChange={vi.fn()}
        onCommandOpenChange={vi.fn()}
        onToggleTheme={vi.fn()}
        onOpenNotifications={vi.fn()}
        onSelectNotification={vi.fn()}
        onMarkAllRead={vi.fn()}
        onNavigateOverlayPath={vi.fn()}
        onSelectModule={vi.fn()}
        onSelectMenu={vi.fn()}
        onSelectSearchAction={vi.fn()}
        onSignOut={vi.fn()}
      />,
      { wrapper: createQueryWrapper() }
    )

    expect(screen.queryByText("Ada Lovelace")).not.toBeInTheDocument()
    expect(screen.queryByRole("status")).not.toBeInTheDocument()

    rerender(
      <AppShellOverlays
        isMobile={true}
        bootstrap={bootstrap}
        theme="light"
        notifications={[]}
        unreadNotificationsCount={2}
        isNotificationsOpen={false}
        isMobileProfileOpen={true}
        isCommandOpen={false}
        splash={{
          mounted: true,
          visible: true,
          progress: 80,
          statusText: "Starting...",
        }}
        onNotificationsOpenChange={vi.fn()}
        onMobileProfileOpenChange={vi.fn()}
        onCommandOpenChange={vi.fn()}
        onToggleTheme={vi.fn()}
        onOpenNotifications={vi.fn()}
        onSelectNotification={vi.fn()}
        onMarkAllRead={vi.fn()}
        onNavigateOverlayPath={vi.fn()}
        onSelectModule={vi.fn()}
        onSelectMenu={vi.fn()}
        onSelectSearchAction={vi.fn()}
        onSignOut={vi.fn()}
      />
    )

    expect(screen.getByText("Ada Lovelace")).toBeInTheDocument()
    expect(screen.getAllByRole("status").length).toBeGreaterThanOrEqual(1)
    expect(screen.getByText("7 authorized modules")).toBeInTheDocument()
    expect(screen.getByText("Starting...")).toBeInTheDocument()
  })
})
