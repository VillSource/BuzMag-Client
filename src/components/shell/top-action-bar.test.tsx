// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig, TenantInfo, UserProfile } from "@/adapters/types"
import { TopActionBar } from "@/components/shell/top-action-bar"
import { createQueryWrapper } from "@/test/utils"

afterEach(() => {
  cleanup()
})

const tenant: TenantInfo = {
  id: "acme",
  name: "Acme Corp",
  brandInitial: "A",
  authorizedModulesCount: 2,
}

const userProfile: UserProfile = {
  id: "u1",
  name: "Alan Turing",
  email: "alan@acme.test",
  initials: "AT",
  role: "Admin",
}

const activeModule: ModuleConfig = {
  id: "crm",
  name: "CRM",
  icon: "users",
  category: "workspace",
  sections: [],
}

describe("TopActionBar", () => {
  it("renders DesktopTopActionBar when isMobile is false with formatted badge count", () => {
    render(
      <TopActionBar
        isMobile={false}
        tenant={tenant}
        user={userProfile}
        activeModule={activeModule}
        isNotificationsPage={false}
        showExpandSecondaryNav={false}
        unreadNotificationsCount={15}
        theme="light"
        onExpandSecondaryNav={vi.fn()}
        onSelectModuleRoot={vi.fn()}
        onSelectMenu={vi.fn()}
        onOpenSearch={vi.fn()}
        onToggleTheme={vi.fn()}
        onOpenNotifications={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Switch to dark mode" })).toBeInTheDocument()
    expect(screen.getByText("9+")).toBeInTheDocument()
  })

  it("renders MobileTopActionBar when isMobile is true and hides zero unread badge", () => {
    render(
      <TopActionBar
        isMobile={true}
        tenant={tenant}
        user={userProfile}
        activeModule={activeModule}
        isNotificationsPage={false}
        showExpandSecondaryNav={false}
        unreadNotificationsCount={0}
        theme="dark"
        onExpandSecondaryNav={vi.fn()}
        onSelectModuleRoot={vi.fn()}
        onSelectMenu={vi.fn()}
        onOpenSearch={vi.fn()}
        onToggleTheme={vi.fn()}
        onOpenNotifications={vi.fn()}
        onOpenProfile={vi.fn()}
      />,
      { wrapper: createQueryWrapper() }
    )

    expect(screen.getByRole("button", { name: "Account menu for Alan Turing" })).toBeInTheDocument()
    expect(screen.queryByText("0")).not.toBeInTheDocument()
  })
})
