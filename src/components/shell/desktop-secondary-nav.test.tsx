// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig } from "@/adapters/types"
import { DesktopSecondaryNav } from "@/components/shell/desktop-secondary-nav"

afterEach(() => {
  cleanup()
})

const moduleConfig: ModuleConfig = {
  id: "crm",
  name: "CRM",
  icon: "users",
  category: "workspace",
  sections: [
    {
      id: "sales",
      label: "Sales",
      defaultOpen: true,
      items: [
        { id: "leads", label: "Leads", badgeCount: 14 },
        { id: "deals", label: "Deals" },
      ],
    },
    {
      id: "archive",
      label: "Archive",
      defaultOpen: false,
      items: [{ id: "lost", label: "Lost Deals" }],
    },
  ],
}

describe("DesktopSecondaryNav", () => {
  it("renders module header, active item, capped badge, and triggers onSelectMenu", async () => {
    const user = userEvent.setup()
    const onSelectMenu = vi.fn()
    const onCollapse = vi.fn()

    render(
      <DesktopSecondaryNav
        module={moduleConfig}
        activeMenuId="leads"
        onSelectMenu={onSelectMenu}
        onCollapse={onCollapse}
      />
    )

    expect(screen.getByText("CRM")).toBeInTheDocument()
    expect(screen.getByText("2 sections · 3 views")).toBeInTheDocument()

    const leadsBtn = screen.getByRole("button", { name: /Leads/i })
    expect(leadsBtn).toHaveAttribute("aria-current", "page")
    expect(screen.getByText("9+")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Deals" }))
    expect(onSelectMenu).toHaveBeenCalledWith("deals")

    const collapseButtons = screen.getAllByRole("button", {
      name: /Collapse menu/i,
    })
    expect(collapseButtons).toHaveLength(2)
    await user.click(collapseButtons[0])
    await user.click(collapseButtons[1])
    expect(onCollapse).toHaveBeenCalledTimes(2)
  })

  it("respects defaultOpen=false and toggles section visibility", async () => {
    const user = userEvent.setup()
    render(
      <DesktopSecondaryNav module={moduleConfig} onSelectMenu={vi.fn()} onCollapse={vi.fn()} />
    )

    expect(screen.queryByRole("button", { name: "Lost Deals" })).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Archive" }))
    expect(screen.getByRole("button", { name: "Lost Deals" })).toBeInTheDocument()
  })

  it("handles module with empty sections", () => {
    render(
      <DesktopSecondaryNav
        module={{ ...moduleConfig, sections: [] }}
        onSelectMenu={vi.fn()}
        onCollapse={vi.fn()}
      />
    )

    expect(screen.getByText("0 sections · 0 views")).toBeInTheDocument()
  })
})
