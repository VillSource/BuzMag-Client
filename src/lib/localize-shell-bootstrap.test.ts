import { describe, expect, it } from "vitest"
import type { ShellBootstrapData } from "@/adapters/types"
import i18n from "@/lib/i18n"
import { getModuleSummary } from "@/lib/shell-utils"
import { localizeShellBootstrap } from "@/lib/localize-shell-bootstrap"

const bootstrap: ShellBootstrapData = {
  tenant: { id: "tenant", name: "Example Company", brandInitial: "E", authorizedModulesCount: 1 },
  user: {
    id: "user",
    name: "Example User",
    email: "user@example.com",
    initials: "EU",
    role: "Admin",
  },
  defaultModuleId: "people",
  modules: [
    {
      id: "people",
      name: "People",
      icon: "users",
      category: "workspace",
      sections: [
        {
          id: "workforce-core",
          label: "People Core",
          items: [{ id: "persons", label: "Persons" }],
        },
      ],
    },
  ],
  quickActions: [
    { id: "action-open-people", label: "Open People Directory", group: "Quick Actions" },
  ],
}

describe("localizeShellBootstrap", () => {
  it("localizes known navigation while keeping IDs, user data, and cached input intact", () => {
    const translated = localizeShellBootstrap(bootstrap, "th")
    expect(translated.modules[0].name).toBe("บุคลากร")
    expect(translated.modules[0].sections[0].items[0]).toMatchObject({
      id: "persons",
      label: "บุคคล",
    })
    expect(translated.quickActions[0].label).toBe("เปิดรายชื่อบุคลากร")
    expect(translated.user.name).toBe("Example User")
    expect(bootstrap.modules[0].name).toBe("People")
    expect(localizeShellBootstrap(bootstrap, "en").modules[0].name).toBe("People")
  })

  it("formats navigation counts in both languages", () => {
    expect(getModuleSummary(bootstrap.modules[0], i18n.getFixedT("en"))).toBe("1 section · 1 view")
    expect(getModuleSummary(bootstrap.modules[0], i18n.getFixedT("th"))).toBe("1 หมวด · 1 มุมมอง")
  })

  it("keeps unknown labels as supplied", () => {
    const custom = {
      ...bootstrap,
      modules: [{ ...bootstrap.modules[0], id: "unknown", name: "Custom" }],
    }
    expect(localizeShellBootstrap(custom, "th").modules[0].name).toBe("Custom")
  })
})
