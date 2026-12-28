// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig, ModuleMenuItem } from "@/adapters/types"
import { DesktopTopActionBar } from "@/components/shell/desktop-top-action-bar"

afterEach(() => {
  cleanup()
})

const activeModule: ModuleConfig = {
  id: "crm",
  name: "CRM",
  icon: "users",
  category: "workspace",
  sections: [],
}

const activeMenu: ModuleMenuItem = {
  id: "deals",
  label: "Deals",
}

describe("DesktopTopActionBar", () => {
  it("renders breadcrumb with clickable module root and menu item", async () => {
    const user = userEvent.setup()
    const onSelectModuleRoot = vi.fn()
    const onExpandSecondaryNav = vi.fn()
    const onOpenSearch = vi.fn()
    const onToggleTheme = vi.fn()
    const onOpenNotifications = vi.fn()

    render(
      <DesktopTopActionBar
        activeModule={activeModule}
        activeMenu={activeMenu}
        showExpandSecondaryNav={true}
        unreadBadge="9+"
        isLoading={true}
        theme="light"
        onExpandSecondaryNav={onExpandSecondaryNav}
        onSelectModuleRoot={onSelectModuleRoot}
        onOpenSearch={onOpenSearch}
        onToggleTheme={onToggleTheme}
        onOpenNotifications={onOpenNotifications}
      />
    )

    await user.click(screen.getByRole("button", { name: "Expand menu" }))
    expect(onExpandSecondaryNav).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "CRM" }))
    expect(onSelectModuleRoot).toHaveBeenCalledTimes(1)
    expect(screen.getByText("Deals")).toBeInTheDocument()
    expect(screen.getByLabelText("Loading page")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Search menus, actions, records/i }))
    expect(onOpenSearch).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Switch to dark mode" }))
    expect(onToggleTheme).toHaveBeenCalledTimes(1)

    expect(screen.getByText("9+")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Open notifications" }))
    expect(onOpenNotifications).toHaveBeenCalledTimes(1)
  })

  it("hides menu breadcrumb for fullWorkspace modules and handles missing activeModule", () => {
    const { rerender } = render(
      <DesktopTopActionBar
        activeModule={{ ...activeModule, fullWorkspace: true }}
        activeMenu={activeMenu}
        showExpandSecondaryNav={false}
        unreadBadge={null}
        isLoading={false}
        theme="dark"
        onExpandSecondaryNav={vi.fn()}
        onSelectModuleRoot={vi.fn()}
        onOpenSearch={vi.fn()}
        onToggleTheme={vi.fn()}
        onOpenNotifications={vi.fn()}
      />
    )

    expect(screen.getByText("CRM")).toBeInTheDocument()
    expect(screen.queryByText("Deals")).not.toBeInTheDocument()
    expect(screen.queryByRole("button", { name: "Expand menu" })).not.toBeInTheDocument()
    expect(screen.queryByLabelText("Loading page")).not.toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Switch to light mode" })).toBeInTheDocument()

    rerender(
      <DesktopTopActionBar
        activeModule={undefined}
        activeMenu={undefined}
        showExpandSecondaryNav={false}
        unreadBadge={null}
        isLoading={false}
        theme="light"
        onExpandSecondaryNav={vi.fn()}
        onSelectModuleRoot={vi.fn()}
        onOpenSearch={vi.fn()}
        onToggleTheme={vi.fn()}
        onOpenNotifications={vi.fn()}
      />
    )

    expect(screen.queryByText("CRM")).not.toBeInTheDocument()
  })
})
