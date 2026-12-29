// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type {
  ModuleConfig,
  ModuleMenuItem,
  ModuleSection,
  TenantInfo,
  UserProfile,
} from "@/adapters/types"
import { MobileTopActionBar } from "@/components/shell/mobile-top-action-bar"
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
  name: "Grace Hopper",
  email: "grace@acme.test",
  initials: "GH",
  role: "Owner",
}

const section: ModuleSection = {
  id: "sales",
  label: "Sales",
  items: [
    { id: "leads", label: "Leads" },
    { id: "deals", label: "Deals" },
  ],
}

const activeModule: ModuleConfig = {
  id: "crm",
  name: "CRM",
  icon: "users",
  category: "workspace",
  sections: [section],
}

const activeMenu: ModuleMenuItem = section.items[0]

describe("MobileTopActionBar", () => {
  it("renders section dropdown and triggers menu selection and top actions", async () => {
    const user = userEvent.setup()
    const onSelectModuleRoot = vi.fn()
    const onSelectMenu = vi.fn()
    const onOpenSearch = vi.fn()
    const onOpenNotifications = vi.fn()
    const onOpenProfile = vi.fn()

    render(
      <MobileTopActionBar
        tenant={tenant}
        user={userProfile}
        activeModule={activeModule}
        activeSection={section}
        activeMenu={activeMenu}
        isNotificationsPage={false}
        unreadBadge="4"
        isLoading={true}
        onSelectModuleRoot={onSelectModuleRoot}
        onSelectMenu={onSelectMenu}
        onOpenSearch={onOpenSearch}
        onOpenNotifications={onOpenNotifications}
        onOpenProfile={onOpenProfile}
      />,
      { wrapper: createQueryWrapper() }
    )

    expect(screen.getByLabelText("Loading page")).toBeInTheDocument()
    expect(screen.getByText("4")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Acme Corp" }))
    expect(onSelectModuleRoot).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: /Sales/i }))
    const sectionMenu = await screen.findByRole("menu")
    await user.click(await screen.findByRole("menuitem", { name: "Deals" }))
    expect(onSelectMenu).toHaveBeenCalledWith("deals")
    await waitFor(() => expect(sectionMenu).not.toBeInTheDocument())

    await user.click(screen.getByRole("button", { name: "Search menus, actions, records" }))
    expect(onOpenSearch).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Notifications" }))
    expect(onOpenNotifications).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Account menu for Grace Hopper" }))
    expect(onOpenProfile).toHaveBeenCalledTimes(1)
  })

  it("renders fallback title on notifications page and fullWorkspace modules", () => {
    const { rerender } = render(
      <MobileTopActionBar
        tenant={tenant}
        user={userProfile}
        activeModule={activeModule}
        activeSection={section}
        activeMenu={activeMenu}
        isNotificationsPage={true}
        unreadBadge={null}
        isLoading={false}
        onSelectModuleRoot={vi.fn()}
        onSelectMenu={vi.fn()}
        onOpenSearch={vi.fn()}
        onOpenNotifications={vi.fn()}
      />,
      { wrapper: createQueryWrapper() }
    )

    expect(screen.getByText("Notifications")).toBeInTheDocument()
    expect(screen.queryByLabelText("Loading page")).not.toBeInTheDocument()

    rerender(
      <MobileTopActionBar
        tenant={tenant}
        user={userProfile}
        activeModule={{ ...activeModule, fullWorkspace: true }}
        isNotificationsPage={false}
        unreadBadge={null}
        isLoading={false}
        onSelectModuleRoot={vi.fn()}
        onSelectMenu={vi.fn()}
        onOpenSearch={vi.fn()}
        onOpenNotifications={vi.fn()}
      />
    )

    expect(screen.getByText("CRM")).toBeInTheDocument()
  })
})
