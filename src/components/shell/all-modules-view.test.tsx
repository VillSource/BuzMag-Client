// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig, TenantInfo } from "@/adapters/types"
import { AllModulesView } from "@/components/shell/all-modules-view"

afterEach(() => {
  cleanup()
})

const tenant: TenantInfo = {
  id: "acme",
  name: "Acme Corp",
  brandInitial: "A",
  authorizedModulesCount: 3,
}

const modules: ModuleConfig[] = [
  {
    id: "crm",
    name: "CRM",
    icon: "users",
    category: "workspace",
    sections: [
      {
        id: "sales",
        label: "Sales Pipeline",
        items: [{ id: "deals", label: "Active Deals" }],
      },
    ],
  },
  {
    id: "chat",
    name: "Team Chat",
    icon: "message-square",
    category: "pinned",
    sections: [],
  },
  {
    id: "settings",
    name: "Settings",
    icon: "settings",
    category: "more",
    sections: [
      {
        id: "general",
        label: "General",
        items: [{ id: "billing", label: "Billing" }],
      },
    ],
  },
]

describe("AllModulesView", () => {
  it("renders grouped categories, header metadata, and close button when provided", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onSelectModule = vi.fn()

    render(
      <AllModulesView
        tenant={tenant}
        modules={modules}
        activeModuleId="crm"
        onSelectModule={onSelectModule}
        onClose={onClose}
      />
    )

    expect(screen.getByRole("heading", { name: "All modules" })).toBeInTheDocument()
    expect(screen.getByText("Acme Corp · 3 authorized modules")).toBeInTheDocument()
    expect(screen.getByText("WORKSPACE")).toBeInTheDocument()
    expect(screen.getByText("PINNED")).toBeInTheDocument()
    expect(screen.getByText("MORE")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /Team Chat/i }))
    expect(onSelectModule).toHaveBeenCalledWith(modules[1])

    await user.click(screen.getByRole("button", { name: "Close all modules" }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("omits close button when onClose is undefined", () => {
    render(<AllModulesView tenant={tenant} modules={modules} onSelectModule={vi.fn()} />)

    expect(screen.queryByRole("button", { name: "Close all modules" })).not.toBeInTheDocument()
  })

  it("filters modules by name, section label, or menu item label case-insensitively", async () => {
    const user = userEvent.setup()
    render(<AllModulesView tenant={tenant} modules={modules} onSelectModule={vi.fn()} />)

    const input = screen.getByLabelText("Filter modules")

    await user.type(input, "  pipeline ")
    expect(screen.getByText("CRM")).toBeInTheDocument()
    expect(screen.queryByText("Team Chat")).not.toBeInTheDocument()
    expect(screen.queryByText("Settings")).not.toBeInTheDocument()

    await user.clear(input)
    await user.type(input, "billing")
    expect(screen.getByText("Settings")).toBeInTheDocument()
    expect(screen.queryByText("CRM")).not.toBeInTheDocument()
  })

  it("shows empty state when no modules match query or modules array is empty", async () => {
    const user = userEvent.setup()
    const { rerender } = render(
      <AllModulesView tenant={tenant} modules={modules} onSelectModule={vi.fn()} />
    )

    await user.type(screen.getByLabelText("Filter modules"), "nonexistent")
    expect(screen.getByText("No modules found")).toBeInTheDocument()
    expect(screen.getByText(/No authorized modules match/i)).toBeInTheDocument()

    rerender(<AllModulesView tenant={tenant} modules={[]} onSelectModule={vi.fn()} />)
    expect(screen.getByText("No modules found")).toBeInTheDocument()
  })

  it("calls onRequestExpand when scrolling down past threshold while collapsed", () => {
    const onRequestExpand = vi.fn()
    const { container } = render(
      <AllModulesView
        tenant={tenant}
        modules={modules}
        isExpanded={false}
        onRequestExpand={onRequestExpand}
        onSelectModule={vi.fn()}
      />
    )

    const viewport = container.querySelector('[data-slot="scroll-area-viewport"]')
    expect(viewport).not.toBeNull()
    if (!viewport) {
      return
    }

    Object.defineProperty(viewport, "scrollTop", { value: 40, configurable: true })
    Object.defineProperty(viewport, "clientHeight", { value: 200, configurable: true })
    Object.defineProperty(viewport, "scrollHeight", { value: 500, configurable: true })

    fireEvent.scroll(viewport)
    expect(onRequestExpand).toHaveBeenCalledTimes(1)
  })

  it("does not call onRequestExpand when already expanded", () => {
    const onRequestExpand = vi.fn()
    const { container } = render(
      <AllModulesView
        tenant={tenant}
        modules={modules}
        isExpanded={true}
        onRequestExpand={onRequestExpand}
        onSelectModule={vi.fn()}
      />
    )

    const viewport = container.querySelector('[data-slot="scroll-area-viewport"]')
    if (!viewport) {
      return
    }

    Object.defineProperty(viewport, "scrollTop", { value: 100, configurable: true })
    Object.defineProperty(viewport, "clientHeight", { value: 200, configurable: true })
    Object.defineProperty(viewport, "scrollHeight", { value: 500, configurable: true })

    fireEvent.scroll(viewport)
    expect(onRequestExpand).not.toHaveBeenCalled()
  })
})
