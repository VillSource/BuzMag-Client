import { describe, expect, it } from "vitest"
import type { ModuleConfig } from "@/adapters/types"
import {
  findMenuLocation,
  formatBadgeCount,
  getModuleDefaultPath,
  getModuleMenuPath,
  getModuleSummary,
} from "@/lib/shell-utils"

function makeModule(overrides: Partial<ModuleConfig> = {}): ModuleConfig {
  return {
    id: "crm",
    name: "CRM",
    icon: "users",
    category: "workspace",
    sections: [
      {
        id: "sales",
        label: "Sales",
        items: [
          { id: "leads", label: "Leads" },
          { id: "deals", label: "Deals" },
        ],
      },
      {
        id: "reports",
        label: "Reports",
        items: [{ id: "pipeline", label: "Pipeline" }],
      },
    ],
    ...overrides,
  }
}

describe("shell-utils (black-box)", () => {
  describe("getModuleDefaultPath", () => {
    it("prefers explicit routePath over section/item ids", () => {
      expect(getModuleDefaultPath(makeModule({ routePath: "/custom/home" }))).toBe("/custom/home")
    })

    it("uses first menu item when routePath is unset", () => {
      expect(getModuleDefaultPath(makeModule())).toBe("/crm/leads")
    })

    it("falls back to module id when sections or items are empty", () => {
      expect(getModuleDefaultPath(makeModule({ sections: [] }))).toBe("/crm")
      expect(
        getModuleDefaultPath(makeModule({ sections: [{ id: "empty", label: "Empty", items: [] }] }))
      ).toBe("/crm")
    })
  })

  describe("getModuleMenuPath", () => {
    it("uses routePath when defined and module/menu path otherwise", () => {
      expect(getModuleMenuPath(makeModule({ routePath: "/chat" }), "threads")).toBe("/chat")
      expect(getModuleMenuPath(makeModule(), "deals")).toBe("/crm/deals")
    })
  })

  describe("getModuleSummary", () => {
    it("pluralizes sections and views accurately", () => {
      expect(getModuleSummary(makeModule())).toBe("2 sections · 3 views")
      expect(
        getModuleSummary(
          makeModule({
            sections: [{ id: "only", label: "Only", items: [{ id: "one", label: "One" }] }],
          })
        )
      ).toBe("1 section · 1 view")
      expect(getModuleSummary(makeModule({ sections: [] }))).toBe("0 sections · 0 views")
    })
  })

  describe("findMenuLocation", () => {
    const mod = makeModule()

    it("returns undefined section and menu when module is undefined", () => {
      expect(findMenuLocation(undefined, "leads")).toEqual({
        section: undefined,
        menu: undefined,
      })
    })

    it("finds matching menu item across sections", () => {
      const result = findMenuLocation(mod, "pipeline")
      expect(result.section?.id).toBe("reports")
      expect(result.menu?.id).toBe("pipeline")
    })

    it("falls back to first section and item when menuId is missing or not found", () => {
      expect(findMenuLocation(mod, undefined).menu?.id).toBe("leads")
      expect(findMenuLocation(mod, "unknown").menu?.id).toBe("leads")
    })

    it("handles module with empty sections", () => {
      expect(findMenuLocation(makeModule({ sections: [] }), "leads")).toEqual({
        section: undefined,
        menu: undefined,
      })
    })
  })

  describe("formatBadgeCount", () => {
    it("returns null for undefined, zero, and negative counts", () => {
      expect(formatBadgeCount(undefined)).toBeNull()
      expect(formatBadgeCount(0)).toBeNull()
      expect(formatBadgeCount(-3)).toBeNull()
    })

    it("formats positive counts up to 9 verbatim and caps > 9 at 9+", () => {
      expect(formatBadgeCount(1)).toBe("1")
      expect(formatBadgeCount(9)).toBe("9")
      expect(formatBadgeCount(10)).toBe("9+")
      expect(formatBadgeCount(999)).toBe("9+")
    })

    it("formats fractional badge counts as integers", () => {
      expect(formatBadgeCount(2.7)).toBe("2")
    })
  })
})
