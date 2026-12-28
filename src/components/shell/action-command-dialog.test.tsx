// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig, SearchActionItem } from "@/adapters/types"
import { ActionCommandDialog } from "@/components/shell/action-command-dialog"

const markNavigatingAwayMock = vi.fn()

vi.mock("@/hooks/use-mobile-back-gesture", () => ({
  useMobileBackGesture: () => ({
    markNavigatingAway: markNavigatingAwayMock,
  }),
}))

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
        items: [{ id: "leads", label: "Leads" }],
      },
    ],
  },
]

const quickActions: SearchActionItem[] = [
  {
    id: "open-notif",
    label: "Open Notifications",
    group: "Navigation",
    icon: "bell",
    actionType: "open-notifications",
  },
  {
    id: "toggle-theme",
    label: "Toggle Theme",
    group: "Appearance",
    icon: "sparkles",
    actionType: "toggle-theme",
  },
]

beforeEach(() => {
  markNavigatingAwayMock.mockReset()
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

describe("ActionCommandDialog", () => {
  it("renders desktop command dialog and triggers module selection and close", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onSelectModule = vi.fn()

    render(
      <ActionCommandDialog
        open={true}
        onOpenChange={onOpenChange}
        isMobile={false}
        modules={modules}
        quickActions={quickActions}
        onSelectModule={onSelectModule}
        onSelectMenu={vi.fn()}
        onSelectAction={vi.fn()}
      />
    )

    expect(screen.getByPlaceholderText("Search menus, actions, records...")).toBeInTheDocument()

    await user.click(screen.getByText("CRM"))
    expect(onOpenChange).toHaveBeenCalledWith(false)
    expect(onSelectModule).toHaveBeenCalledWith(modules[0])
  })

  it("renders mobile drawer with clear and close buttons", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <ActionCommandDialog
        open={true}
        onOpenChange={onOpenChange}
        isMobile={true}
        modules={modules}
        quickActions={quickActions}
        onSelectModule={vi.fn()}
        onSelectMenu={vi.fn()}
        onSelectAction={vi.fn()}
      />
    )

    const input = screen.getByPlaceholderText("Search menus, actions, records...")
    expect(screen.queryByRole("button", { name: "Clear search" })).not.toBeInTheDocument()

    await user.type(input, "CRM")
    const clearBtn = screen.getByRole("button", { name: "Clear search" })
    await user.click(clearBtn)
    expect(input).toHaveValue("")

    await user.click(screen.getByRole("button", { name: "Close search" }))
    expect(onOpenChange).toHaveBeenCalledWith(false)
  })

  it("calls markNavigatingAway for open-notifications action but not toggle-theme", async () => {
    const user = userEvent.setup()
    const onSelectAction = vi.fn()

    const { rerender } = render(
      <ActionCommandDialog
        open={true}
        onOpenChange={vi.fn()}
        isMobile={true}
        modules={modules}
        quickActions={quickActions}
        onSelectModule={vi.fn()}
        onSelectMenu={vi.fn()}
        onSelectAction={onSelectAction}
      />
    )

    await user.click(screen.getByText("Toggle Theme"))
    expect(markNavigatingAwayMock).not.toHaveBeenCalled()
    expect(onSelectAction).toHaveBeenCalledWith(quickActions[1])

    rerender(
      <ActionCommandDialog
        open={true}
        onOpenChange={vi.fn()}
        isMobile={true}
        modules={modules}
        quickActions={quickActions}
        onSelectModule={vi.fn()}
        onSelectMenu={vi.fn()}
        onSelectAction={onSelectAction}
      />
    )

    await user.click(screen.getByText("Open Notifications"))
    expect(markNavigatingAwayMock).toHaveBeenCalledTimes(1)
    expect(onSelectAction).toHaveBeenCalledWith(quickActions[0])
  })
})
