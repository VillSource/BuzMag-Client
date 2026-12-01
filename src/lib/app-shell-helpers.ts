import type {
  ModuleConfig,
  ModuleSection,
  ShellBootstrapData,
} from "@/adapters/types"

export function resolveActiveModule(
  bootstrap: ShellBootstrapData | undefined,
  isNotificationsPage: boolean,
  firstSegment?: string
) {
  if (!bootstrap || isNotificationsPage) {
    return undefined
  }
  const matched = firstSegment
    ? bootstrap.modules.find((mod) => mod.id === firstSegment)
    : undefined
  if (matched) {
    return matched
  }
  return (
    bootstrap.modules.find((mod) => mod.id === bootstrap.defaultModuleId) ??
    bootstrap.modules[0]
  )
}

export function computeRailModules(
  modules: ModuleConfig[],
  activeModule?: ModuleConfig
) {
  const primary = modules.filter(
    (mod) => mod.category === "workspace" || mod.category === "pinned"
  )
  if (activeModule && !primary.some((mod) => mod.id === activeModule.id)) {
    return [...primary, activeModule]
  }
  return primary
}

export function computeMobileDockModules(modules: ModuleConfig[]) {
  return modules
    .filter((mod) => mod.showInMobileDock)
    .toSorted(
      (a, b) => (a.mobileDockOrder ?? 999) - (b.mobileDockOrder ?? 999)
    )
}

export interface ShellLayoutFlagsInput {
  isMobile: boolean
  isMobileImmersive: boolean
  isNotificationsPage: boolean
  isSecondaryNavCollapsed: boolean
  activeModule?: ModuleConfig
  activeSection?: ModuleSection
  bootstrap?: ShellBootstrapData
}

function resolveShowSingleMobileTab(
  activeSection?: ModuleSection,
  activeModule?: ModuleConfig,
  bootstrap?: ShellBootstrapData
) {
  if (activeSection?.showMobileTabsWhenSingle !== undefined) {
    return activeSection.showMobileTabsWhenSingle
  }
  if (activeModule?.showMobileTabsWhenSingle !== undefined) {
    return activeModule.showMobileTabsWhenSingle
  }
  return bootstrap?.uiConfig?.showMobileTabsWhenSingle ?? false
}

function canShowMobileTabs(input: {
  showMobileChrome: boolean
  isNotificationsPage: boolean
  activeModule?: ModuleConfig
  activeSection?: ModuleSection
  showSingleMobileTab: boolean
}) {
  if (!input.showMobileChrome || input.isNotificationsPage) {
    return false
  }
  if (!input.activeSection || input.activeModule?.fullWorkspace) {
    return false
  }
  return input.showSingleMobileTab || input.activeSection.items.length > 1
}

export function computeShellLayoutFlags(input: ShellLayoutFlagsInput) {
  const hasModuleSidebar =
    !input.isMobile &&
    input.activeModule !== undefined &&
    !input.activeModule.fullWorkspace
  const showMobileChrome = input.isMobile && !input.isMobileImmersive
  const showSingleMobileTab = resolveShowSingleMobileTab(
    input.activeSection,
    input.activeModule,
    input.bootstrap
  )

  return {
    showTopBar: !input.isMobile || showMobileChrome,
    showDesktopSecondaryNav:
      hasModuleSidebar && !input.isSecondaryNavCollapsed,
    showExpandSecondaryNav: hasModuleSidebar && input.isSecondaryNavCollapsed,
    showMobileChrome,
    showSingleMobileTab,
    showMobileTabs: canShowMobileTabs({
      showMobileChrome,
      isNotificationsPage: input.isNotificationsPage,
      activeModule: input.activeModule,
      activeSection: input.activeSection,
      showSingleMobileTab,
    }),
  }
}
