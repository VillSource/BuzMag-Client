// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, describe, expect, it, vi } from "vitest"
import type { ModuleConfig } from "@/adapters/types"
import { ModuleGridCard } from "@/components/shell/module-grid-card"

afterEach(() => {
  cleanup()
})

const makeModule = (overrides: Partial<ModuleConfig> = {}): ModuleConfig => ({
  id: "crm",
  name: "CRM",
  icon: "users",
  category: "workspace",
  sections: [
    {
      id: "main",
      label: "Main",
      items: [{ id: "leads", label: "Leads" }],
    },
  ],
  ...overrides,
})

describe("ModuleGridCard", () => {
  it("renders module name, summary, and triggers onSelect on click", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const mod = makeModule({ badgeCount: 3 })

    render(<ModuleGridCard module={mod} isActive={false} onSelect={onSelect} />)

    expect(screen.getByText("CRM")).toBeInTheDocument()
    expect(screen.getByText("1 section · 1 view")).toBeInTheDocument()
    expect(screen.getByText("3")).toBeInTheDocument()

    await user.click(screen.getByRole("button"))
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(onSelect).toHaveBeenCalledWith(mod)
  })

  it("caps badge display at 9+ when badgeCount exceeds 9 and hides badge when 0", () => {
    const { rerender } = render(
      <ModuleGridCard module={makeModule({ badgeCount: 15 })} isActive={true} onSelect={vi.fn()} />
    )
    expect(screen.getByText("9+")).toBeInTheDocument()

    rerender(
      <ModuleGridCard module={makeModule({ badgeCount: 0 })} isActive={false} onSelect={vi.fn()} />
    )
    expect(screen.queryByText("0")).not.toBeInTheDocument()
    expect(screen.queryByText("9+")).not.toBeInTheDocument()
  })

  it("shows active ring styling when isActive is true", () => {
    const { container } = render(
      <ModuleGridCard module={makeModule()} isActive={true} onSelect={vi.fn()} />
    )

    expect(container.querySelector(".ring-primary")).toBeInTheDocument()
  })
})
