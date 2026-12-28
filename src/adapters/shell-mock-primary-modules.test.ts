import { describe, expect, it } from "vitest"
import { PRIMARY_MOCK_MODULES } from "@/adapters/shell-mock-primary-modules"

describe("adapters/shell-mock-primary-modules", () => {
  it("contains unique module IDs with non-empty names and sections", () => {
    expect(PRIMARY_MOCK_MODULES.length).toBeGreaterThan(0)
    const ids = new Set<string>()

    for (const mod of PRIMARY_MOCK_MODULES) {
      expect(mod.id.trim().length).toBeGreaterThan(0)
      expect(ids.has(mod.id)).toBe(false)
      ids.add(mod.id)
      expect(mod.name.trim().length).toBeGreaterThan(0)
      expect(mod.sections.length).toBeGreaterThan(0)
    }
  })

  it("assigns unique mobileDockOrder values across mobile dock modules", () => {
    const dockModules = PRIMARY_MOCK_MODULES.filter((m) => m.showInMobileDock)
    const seenOrders = new Map<number, string[]>()

    for (const mod of dockModules) {
      expect(typeof mod.mobileDockOrder).toBe("number")
      const order = mod.mobileDockOrder as number
      const existing = seenOrders.get(order) ?? []
      seenOrders.set(order, [...existing, mod.id])
    }

    const collisions = [...seenOrders.entries()].filter(([, modIds]) => modIds.length > 1)
    expect(collisions).toEqual([])
  })
})
