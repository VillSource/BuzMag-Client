// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig, TenantInfo } from "@/adapters/types"
import { MobileBottomDock } from "@/components/shell/mobile-bottom-dock"

afterEach(() => {
  cleanup()
})

const tenant: TenantInfo = {
  id: "acme",
  name: "Acme Corp",
  brandInitial: "A",
  authorizedModulesCount: 3,
}

const dockModules: ModuleConfig[] = [
  {
    id: "chat",
    name: "Chat",
    icon: "message-square",
    category: "pinned",
    badgeCount: 11,
    sections: [],
  },
  {
    id: "crm",
    name: "CRM",
    icon: "users",
    category: "workspace",
    sections: [],
  },
]

const moreModule: ModuleConfig = {
  id: "reports",
  name: "Reports",
  icon: "bar-chart-3",
  category: "more",
  sections: [],
}

const allModules: ModuleConfig[] = [...dockModules, moreModule]

describe("MobileBottomDock", () => {
  it("renders dock modules with active state and capped badge, and handles selection", async () => {
    const user = userEvent.setup()
    const onSelectModule = vi.fn()

    render(
      <MobileBottomDock
        tenant={tenant}
        dockModules={dockModules}
        allModules={allModules}
        activeModuleId="chat"
        onSelectModule={onSelectModule}
      />
    )

    const chatBtn = screen.getByRole("button", { name: /Chat/i })
    expect(chatBtn).toHaveAttribute("aria-current", "page")
    expect(screen.getByText("9+")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "CRM" }))
    expect(onSelectModule).toHaveBeenCalledWith(dockModules[1])
  })

  it("opens All modules drawer and selects a module", async () => {
    const user = userEvent.setup()
    const onSelectModule = vi.fn()

    render(
      <MobileBottomDock
        tenant={tenant}
        dockModules={dockModules}
        allModules={allModules}
        activeModuleId="reports"
        onSelectModule={onSelectModule}
      />
    )

    await user.click(screen.getByRole("button", { name: "All" }))
    expect(screen.getAllByRole("heading", { name: "All modules" }).length).toBeGreaterThanOrEqual(1)

    await user.click(screen.getByRole("button", { name: /Reports/i }))
    expect(onSelectModule).toHaveBeenCalledWith(moreModule)
  })
})
