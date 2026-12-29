import type { TFunction } from "i18next"
import type { ModuleConfig, ModuleMenuItem, ModuleSection } from "@/adapters/types"

export function getModuleDefaultPath(module: ModuleConfig): string {
  if (module.routePath) {
    return module.routePath
  }
  const firstMenu = module.sections[0]?.items[0]
  if (firstMenu) {
    return `/${module.id}/${firstMenu.id}`
  }
  return `/${module.id}`
}

export function getModuleMenuPath(module: ModuleConfig, menuId: string): string {
  if (module.routePath) {
    return module.routePath
  }
  return `/${module.id}/${menuId}`
}

export function getModuleSummary(module: ModuleConfig, t?: TFunction): string {
  const sectionCount = module.sections.length
  const viewCount = module.sections.reduce((total, section) => total + section.items.length, 0)
  if (t)
    return `${t("shell.sectionCount", { count: sectionCount })} · ${t("shell.viewCount", { count: viewCount })}`
  const sectionLabel = sectionCount === 1 ? "section" : "sections"
  const viewLabel = viewCount === 1 ? "view" : "views"
  return `${sectionCount} ${sectionLabel} · ${viewCount} ${viewLabel}`
}

export function findMenuLocation(
  module: ModuleConfig | undefined,
  menuId: string | undefined
): { section: ModuleSection | undefined; menu: ModuleMenuItem | undefined } {
  if (!module) {
    return { section: undefined, menu: undefined }
  }
  if (menuId) {
    for (const section of module.sections) {
      const found = section.items.find((item) => item.id === menuId)
      if (found) {
        return { section, menu: found }
      }
    }
  }
  const fallbackSection = module.sections[0]
  return {
    section: fallbackSection,
    menu: fallbackSection?.items[0],
  }
}

export function formatBadgeCount(count: number | undefined): string | null {
  const wholeCount = Number.isFinite(count) ? Math.trunc(count ?? 0) : 0
  if (wholeCount <= 0) {
    return null
  }
  return wholeCount > 9 ? "9+" : String(wholeCount)
}
