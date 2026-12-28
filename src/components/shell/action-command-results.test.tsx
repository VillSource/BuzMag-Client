// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig, SearchActionItem } from "@/adapters/types"
import { ActionCommandResults } from "@/components/shell/action-command-results"
import { Command, CommandList } from "@/components/ui/command"

beforeEach(() => {
  globalThis.ResizeObserver = class ResizeObserver {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Element.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
})

const quickActions: SearchActionItem[] = [
  {
    id: "toggle-theme",
    label: "Toggle theme",
    group: "Appearance",
    icon: "sparkles",
    shortcut: ["⌘", "T"],
    actionType: "toggle-theme",
  },
]

const modules: ModuleConfig[] = [
  {
    id: "crm",
    name: "CRM",
    icon: "users",
    category: "workspace",
    sections: [
      {
        id: "sales",
        label: "Sales",
        items: [{ id: "leads", label: "Leads", icon: "user-check" }],
      },
    ],
  },
  {
    id: "chat",
    name: "Chat",
    icon: "message-square",
    category: "pinned",
    fullWorkspace: true,
    sections: [
      {
        id: "hidden",
        label: "Hidden",
        items: [{ id: "dm", label: "Direct Messages" }],
      },
    ],
  },
]

describe("ActionCommandResults", () => {
  it("renders quick actions, modules, and non-fullWorkspace menu items", async () => {
    const user = userEvent.setup()
    const onSelectAction = vi.fn()
    const onSelectModule = vi.fn()
    const onSelectMenu = vi.fn()

    render(
      <Command>
        <CommandList>
          <ActionCommandResults
            isMobile={false}
            modules={modules}
            quickActions={quickActions}
            onSelectAction={onSelectAction}
            onSelectModule={onSelectModule}
            onSelectMenu={onSelectMenu}
          />
        </CommandList>
      </Command>
    )

    expect(screen.getByText("Quick Actions")).toBeInTheDocument()
    expect(screen.getByText("Toggle theme")).toBeInTheDocument()
    expect(screen.getByText("⌘T")).toBeInTheDocument()
    expect(screen.getByText("Modules")).toBeInTheDocument()
    expect(screen.getByText("Menus & Views")).toBeInTheDocument()
    expect(screen.getByText("CRM / Leads")).toBeInTheDocument()
    expect(screen.queryByText("Chat / Direct Messages")).not.toBeInTheDocument()

    await user.click(screen.getByText("Toggle theme"))
    expect(onSelectAction).toHaveBeenCalledWith(quickActions[0])

    await user.click(screen.getByText("CRM"))
    expect(onSelectModule).toHaveBeenCalledWith(modules[0])

    await user.click(screen.getByText("CRM / Leads"))
    expect(onSelectMenu).toHaveBeenCalledWith(modules[0], "leads")
  })

  it("handles empty modules and quickActions without crashing", () => {
    render(
      <Command>
        <CommandList>
          <ActionCommandResults
            isMobile={true}
            modules={[]}
            quickActions={[]}
            onSelectAction={vi.fn()}
            onSelectModule={vi.fn()}
            onSelectMenu={vi.fn()}
          />
        </CommandList>
      </Command>
    )

    expect(screen.getByText("Quick Actions")).toBeInTheDocument()
    expect(screen.getByText("Modules")).toBeInTheDocument()
    expect(screen.getByText("Menus & Views")).toBeInTheDocument()
  })
})
