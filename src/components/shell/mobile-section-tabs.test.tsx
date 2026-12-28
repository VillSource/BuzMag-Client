// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import type { ModuleSection } from "@/adapters/types"
import { MobileSectionTabs } from "@/components/shell/mobile-section-tabs"

beforeEach(() => {
  HTMLElement.prototype.scrollIntoView = vi.fn()
})

afterEach(() => {
  cleanup()
})

const multiSection: ModuleSection = {
  id: "sales",
  label: "Sales",
  items: [
    { id: "leads", label: "Leads" },
    { id: "deals", label: "Deals" },
  ],
}

const singleSection: ModuleSection = {
  id: "overview",
  label: "Overview",
  items: [{ id: "home", label: "Home" }],
}

describe("MobileSectionTabs", () => {
  it("hides when section has 0 items or 1 item by default", () => {
    const { container, rerender } = render(
      <MobileSectionTabs
        section={{ id: "empty", label: "Empty", items: [] }}
        onSelectMenu={vi.fn()}
      />
    )
    expect(container.firstChild).toBeNull()

    rerender(<MobileSectionTabs section={singleSection} onSelectMenu={vi.fn()} />)
    expect(container.firstChild).toBeNull()
  })

  it("renders single item tab when showWhenSingleItem is true", () => {
    render(
      <MobileSectionTabs section={singleSection} showWhenSingleItem={true} onSelectMenu={vi.fn()} />
    )

    expect(screen.getByRole("tab", { name: "Home" })).toBeInTheDocument()
  })

  it("renders multiple tabs, falls back to first item, and calls onSelectMenu on click", async () => {
    const user = userEvent.setup()
    const onSelectMenu = vi.fn()

    render(<MobileSectionTabs section={multiSection} onSelectMenu={onSelectMenu} />)

    const leadsTab = screen.getByRole("tab", { name: "Leads" })
    const dealsTab = screen.getByRole("tab", { name: "Deals" })
    expect(leadsTab).toHaveAttribute("aria-selected", "true")

    await user.click(dealsTab)
    expect(onSelectMenu).toHaveBeenCalledWith("deals")
  })
})
