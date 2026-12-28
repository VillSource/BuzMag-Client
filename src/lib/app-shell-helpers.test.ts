import { describe, expect, it } from "vitest"
import type { ModuleConfig, ModuleSection, ShellBootstrapData } from "@/adapters/types"
import {
  computeMobileDockModules,
  computeRailModules,
  computeShellLayoutFlags,
  resolveActiveModule,
} from "@/lib/app-shell-helpers"

function makeSection(overrides: Partial<ModuleSection> = {}): ModuleSection {
  return {
    id: "sec-1",
    label: "Main",
    items: [{ id: "item-1", label: "Item 1" }],
    ...overrides,
  }
}

function makeModule(overrides: Partial<ModuleConfig> = {}): ModuleConfig {
  return {
    id: "mod-a",
    name: "Module A",
    icon: "folder",
    category: "workspace",
    sections: [makeSection()],
    ...overrides,
  }
}

function makeBootstrap(overrides: Partial<ShellBootstrapData> = {}): ShellBootstrapData {
  return {
    modules: [
      makeModule({ id: "chat", category: "pinned" }),
      makeModule({ id: "files", category: "workspace" }),
      makeModule({ id: "admin", category: "admin" }),
    ],
    defaultModuleId: "files",
    ...overrides,
  }
}

describe("app-shell-helpers (black-box)", () => {
  describe("resolveActiveModule", () => {
    it("returns undefined when bootstrap is missing or on notifications page", () => {
      const bootstrap = makeBootstrap()
      expect(resolveActiveModule(undefined, false, "chat")).toBeUndefined()
      expect(resolveActiveModule(bootstrap, true, "chat")).toBeUndefined()
      expect(resolveActiveModule(bootstrap, true)).toBeUndefined()
    })

    it("matches module by exact firstSegment", () => {
      const bootstrap = makeBootstrap()
      expect(resolveActiveModule(bootstrap, false, "admin")?.id).toBe("admin")
      expect(resolveActiveModule(bootstrap, false, "chat")?.id).toBe("chat")
    })

    it("falls back to defaultModuleId when segment is missing or unknown", () => {
      const bootstrap = makeBootstrap()
      expect(resolveActiveModule(bootstrap, false, undefined)?.id).toBe("files")
      expect(resolveActiveModule(bootstrap, false, "")?.id).toBe("files")
      expect(resolveActiveModule(bootstrap, false, "nonexistent")?.id).toBe("files")
    })

    it("falls back to first module when defaultModuleId is not found", () => {
      const bootstrap = makeBootstrap({ defaultModuleId: "missing" })
      expect(resolveActiveModule(bootstrap, false, "unknown")?.id).toBe("chat")
    })

    it("returns undefined when modules list is empty", () => {
      const bootstrap = makeBootstrap({ modules: [], defaultModuleId: "chat" })
      expect(resolveActiveModule(bootstrap, false, "chat")).toBeUndefined()
    })
  })

  describe("computeRailModules", () => {
    const pinned = makeModule({ id: "chat", category: "pinned" })
    const workspace = makeModule({ id: "files", category: "workspace" })
    const admin = makeModule({ id: "admin", category: "admin" })
    const settings = makeModule({ id: "settings", category: "settings" })

    it("keeps only workspace and pinned modules when no active module is passed", () => {
      const modules = [pinned, workspace, admin, settings]
      expect(computeRailModules(modules).map((m) => m.id)).toEqual(["chat", "files"])
    })

    it("does not duplicate activeModule when already in primary rail", () => {
      const modules = [pinned, workspace, admin]
      expect(computeRailModules(modules, workspace).map((m) => m.id)).toEqual(["chat", "files"])
    })

    it("appends activeModule when it is outside workspace/pinned categories", () => {
      const modules = [pinned, workspace, admin]
      const result = computeRailModules(modules, admin)
      expect(result.map((m) => m.id)).toEqual(["chat", "files", "admin"])
    })

    it("handles empty modules list cleanly", () => {
      expect(computeRailModules([])).toEqual([])
      expect(computeRailModules([], admin).map((m) => m.id)).toEqual(["admin"])
    })
  })

  describe("computeMobileDockModules", () => {
    it("filters to showInMobileDock and sorts ascending by mobileDockOrder with 999 fallback", () => {
      const input = [
        makeModule({ id: "no-dock", showInMobileDock: false, mobileDockOrder: 1 }),
        makeModule({ id: "unordered", showInMobileDock: true }),
        makeModule({ id: "order-2", showInMobileDock: true, mobileDockOrder: 2 }),
        makeModule({ id: "order-1", showInMobileDock: true, mobileDockOrder: 1 }),
        makeModule({ id: "order-0", showInMobileDock: true, mobileDockOrder: 0 }),
      ]
      const originalIds = input.map((m) => m.id)
      const result = computeMobileDockModules(input)
      expect(result.map((m) => m.id)).toEqual(["order-0", "order-1", "order-2", "unordered"])
      expect(input.map((m) => m.id)).toEqual(originalIds)
    })

    it("returns empty array when no modules opt in", () => {
      expect(computeMobileDockModules([makeModule({ id: "a" })])).toEqual([])
      expect(computeMobileDockModules([])).toEqual([])
    })
  })

  describe("computeShellLayoutFlags", () => {
    it("desktop with normal module and expanded secondary nav", () => {
      const flags = computeShellLayoutFlags({
        isMobile: false,
        isMobileImmersive: false,
        isNotificationsPage: false,
        isSecondaryNavCollapsed: false,
        activeModule: makeModule({ fullWorkspace: false }),
        activeSection: makeSection({
          items: [
            { id: "a", label: "A" },
            { id: "b", label: "B" },
          ],
        }),
      })
      expect(flags).toEqual({
        showTopBar: true,
        showDesktopSecondaryNav: true,
        showExpandSecondaryNav: false,
        showMobileChrome: false,
        showSingleMobileTab: false,
        showMobileTabs: false,
      })
    })

    it("desktop with collapsed secondary nav exposes expand toggle", () => {
      const flags = computeShellLayoutFlags({
        isMobile: false,
        isMobileImmersive: false,
        isNotificationsPage: false,
        isSecondaryNavCollapsed: true,
        activeModule: makeModule({ fullWorkspace: false }),
      })
      expect(flags.showDesktopSecondaryNav).toBe(false)
      expect(flags.showExpandSecondaryNav).toBe(true)
    })

    it("desktop with fullWorkspace or missing activeModule hides secondary nav and toggle", () => {
      expect(
        computeShellLayoutFlags({
          isMobile: false,
          isMobileImmersive: false,
          isNotificationsPage: false,
          isSecondaryNavCollapsed: true,
          activeModule: makeModule({ fullWorkspace: true }),
        })
      ).toMatchObject({ showDesktopSecondaryNav: false, showExpandSecondaryNav: false })

      expect(
        computeShellLayoutFlags({
          isMobile: false,
          isMobileImmersive: false,
          isNotificationsPage: true,
          isSecondaryNavCollapsed: false,
          activeModule: undefined,
        })
      ).toMatchObject({ showDesktopSecondaryNav: false, showExpandSecondaryNav: false })
    })

    it("mobile immersive hides top bar, mobile chrome, and tabs", () => {
      const flags = computeShellLayoutFlags({
        isMobile: true,
        isMobileImmersive: true,
        isNotificationsPage: false,
        isSecondaryNavCollapsed: false,
        activeModule: makeModule(),
        activeSection: makeSection({
          items: [
            { id: "a", label: "A" },
            { id: "b", label: "B" },
          ],
        }),
      })
      expect(flags).toMatchObject({
        showTopBar: false,
        showMobileChrome: false,
        showMobileTabs: false,
        showDesktopSecondaryNav: false,
      })
    })

    it("mobile shows tabs when section has >1 items unless notifications or fullWorkspace", () => {
      const twoItems = makeSection({
        items: [
          { id: "a", label: "A" },
          { id: "b", label: "B" },
        ],
      })
      expect(
        computeShellLayoutFlags({
          isMobile: true,
          isMobileImmersive: false,
          isNotificationsPage: false,
          isSecondaryNavCollapsed: false,
          activeModule: makeModule(),
          activeSection: twoItems,
        }).showMobileTabs
      ).toBe(true)

      expect(
        computeShellLayoutFlags({
          isMobile: true,
          isMobileImmersive: false,
          isNotificationsPage: true,
          isSecondaryNavCollapsed: false,
          activeModule: makeModule(),
          activeSection: twoItems,
        }).showMobileTabs
      ).toBe(false)

      expect(
        computeShellLayoutFlags({
          isMobile: true,
          isMobileImmersive: false,
          isNotificationsPage: false,
          isSecondaryNavCollapsed: false,
          activeModule: makeModule({ fullWorkspace: true }),
          activeSection: twoItems,
        }).showMobileTabs
      ).toBe(false)
    })

    it("applies showMobileTabsWhenSingle precedence: section > module > bootstrap > false", () => {
      const single = makeSection({
        items: [{ id: "a", label: "A" }],
        showMobileTabsWhenSingle: false,
      })
      const modTrue = makeModule({ showMobileTabsWhenSingle: true })
      const bootTrue = makeBootstrap({ uiConfig: { showMobileTabsWhenSingle: true } })

      expect(
        computeShellLayoutFlags({
          isMobile: true,
          isMobileImmersive: false,
          isNotificationsPage: false,
          isSecondaryNavCollapsed: false,
          activeModule: modTrue,
          activeSection: single,
          bootstrap: bootTrue,
        })
      ).toMatchObject({ showSingleMobileTab: false, showMobileTabs: false })

      expect(
        computeShellLayoutFlags({
          isMobile: true,
          isMobileImmersive: false,
          isNotificationsPage: false,
          isSecondaryNavCollapsed: false,
          activeModule: makeModule({ showMobileTabsWhenSingle: true }),
          activeSection: makeSection({ items: [{ id: "a", label: "A" }] }),
          bootstrap: makeBootstrap({ uiConfig: { showMobileTabsWhenSingle: false } }),
        })
      ).toMatchObject({ showSingleMobileTab: true, showMobileTabs: true })

      expect(
        computeShellLayoutFlags({
          isMobile: true,
          isMobileImmersive: false,
          isNotificationsPage: false,
          isSecondaryNavCollapsed: false,
          activeModule: makeModule(),
          activeSection: makeSection({ items: [{ id: "a", label: "A" }] }),
          bootstrap: bootTrue,
        })
      ).toMatchObject({ showSingleMobileTab: true, showMobileTabs: true })
    })
  })
})
