// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig, TenantInfo, UserProfile } from "@/adapters/types"
import { DesktopMiniRail } from "@/components/shell/desktop-mini-rail"
import { TooltipProvider } from "@/components/ui/tooltip"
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
  name: "Ada Lovelace",
  email: "ada@acme.test",
  initials: "AL",
  role: "Admin",
}

const railModules: ModuleConfig[] = [
  {
    id: "crm",
    name: "CRM",
    icon: "users",
    category: "workspace",
    badgeCount: 12,
    sections: [],
  },
]

const extraModule: ModuleConfig = {
  id: "settings",
  name: "Settings",
  icon: "settings",
  category: "more",
  sections: [],
}

const allModules: ModuleConfig[] = [...railModules, extraModule]

function renderRail(overrides: Partial<Parameters<typeof DesktopMiniRail>[0]> = {}) {
  const props = {
    tenant,
    user: userProfile,
    railModules,
    allModules,
    activeModuleId: "crm",
    onSelectModule: vi.fn(),
    onBrandClick: vi.fn(),
    onOpenProfile: vi.fn(),
    onSignOut: vi.fn(),
    ...overrides,
  }
  render(
    <TooltipProvider>
      <DesktopMiniRail {...props} />
    </TooltipProvider>,
    { wrapper: createQueryWrapper() }
  )
  return props
}

describe("DesktopMiniRail", () => {
  it("renders brand button, active rail module with capped badge, and handles clicks", async () => {
    const user = userEvent.setup()
    const props = renderRail()

    await user.click(screen.getByRole("button", { name: "Acme Corp" }))
    expect(props.onBrandClick).toHaveBeenCalledTimes(1)

    const crmBtn = screen.getByRole("button", { name: "CRM" })
    expect(crmBtn).toHaveAttribute("aria-current", "page")
    expect(screen.getByText("9+")).toBeInTheDocument()

    await user.click(crmBtn)
    expect(props.onSelectModule).toHaveBeenCalledWith(railModules[0])
  })

  it("opens All modules popover and selects a module", async () => {
    const user = userEvent.setup()
    const props = renderRail()

    await user.click(screen.getByRole("button", { name: "All modules" }))
    expect(screen.getByRole("heading", { name: "All modules" })).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Settings/i }))
    expect(props.onSelectModule).toHaveBeenCalledWith(extraModule)
  })

  it("opens account menu and triggers My Profile and Sign out", async () => {
    const user = userEvent.setup()
    const props = renderRail()

    await user.click(screen.getByRole("button", { name: "Account menu for Ada Lovelace" }))
    expect(await screen.findByText("ada@acme.test")).toBeInTheDocument()
    expect(screen.getByText("Admin")).toBeInTheDocument()

    const accountMenu = await screen.findByRole("menu")
    await user.click(await screen.findByRole("menuitem", { name: "My Profile" }))
    expect(props.onOpenProfile).toHaveBeenCalledTimes(1)
    await waitFor(() => expect(accountMenu).not.toBeInTheDocument())

    await user.click(screen.getByRole("button", { name: "Account menu for Ada Lovelace" }))
    await user.click(await screen.findByRole("menuitem", { name: "Sign out" }))
    expect(props.onSignOut).toHaveBeenCalledTimes(1)
  })
})
