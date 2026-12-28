// @vitest-environment jsdom
import "@testing-library/jest-dom/vitest"
import { cleanup, render, screen } from "@testing-library/react"
import { afterEach, describe, expect, it } from "vitest"
import type { ModuleConfig, ModuleMenuItem, ModuleSection } from "@/adapters/types"
import { WorkspacePlaceholder } from "@/components/shell/workspace-placeholder"

afterEach(() => {
  cleanup()
})

const baseModule: ModuleConfig = {
  id: "crm",
  name: "CRM",
  icon: "users",
  category: "workspace",
  sections: [],
}

const section: ModuleSection = {
  id: "pipeline",
  label: "Pipeline",
  items: [],
}

const menuWithDescription: ModuleMenuItem = {
  id: "deals",
  label: "Deals",
  icon: "briefcase",
  description: "Track active opportunities.",
}

const menuWithoutDescription: ModuleMenuItem = {
  id: "leads",
  label: "Leads",
}

describe("WorkspacePlaceholder", () => {
  it("renders full details when module, section, and menu with description are provided", () => {
    render(
      <WorkspacePlaceholder
        module={baseModule}
        section={section}
        menu={menuWithDescription}
        pathname="/crm/deals"
      />
    )

    expect(screen.getByRole("heading", { name: "CRM — Deals" })).toBeInTheDocument()
    expect(screen.getByText("Pipeline")).toBeInTheDocument()
    expect(screen.getByText("/crm/deals")).toBeInTheDocument()
    expect(screen.getByText("Track active opportunities.")).toBeInTheDocument()
    expect(screen.getByText("Deals Workspace")).toBeInTheDocument()
    expect(screen.getByText("Module: crm · Section: pipeline · View: deals")).toBeInTheDocument()
  })

  it("uses fallback description when menu description is omitted", () => {
    render(
      <WorkspacePlaceholder
        module={baseModule}
        section={section}
        menu={menuWithoutDescription}
        pathname="/crm/leads"
      />
    )

    expect(screen.getByText("Active workspace placeholder for CRM / Leads.")).toBeInTheDocument()
  })

  it("renders module-only details when section and menu are omitted", () => {
    render(<WorkspacePlaceholder module={baseModule} pathname="/crm" />)

    expect(screen.getByRole("heading", { name: "CRM" })).toBeInTheDocument()
    expect(screen.getByText("Active workspace placeholder for CRM.")).toBeInTheDocument()
    expect(screen.getByText("CRM Workspace")).toBeInTheDocument()
    expect(screen.getByText("Module: crm")).toBeInTheDocument()
    expect(screen.queryByText("Pipeline")).not.toBeInTheDocument()
  })
})
