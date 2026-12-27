import type {
  ModuleConfig,
  ModuleMenuItem,
  ModuleSection,
  TenantInfo,
  UserProfile,
} from "@/adapters/types"
import { DesktopTopActionBar } from "@/components/shell/desktop-top-action-bar"
import { MobileTopActionBar } from "@/components/shell/mobile-top-action-bar"
import type { ThemeMode } from "@/components/theme-context"
import { formatBadgeCount } from "@/lib/shell-utils"

export interface TopActionBarProps {
  isMobile: boolean
  tenant: TenantInfo
  user: UserProfile
  activeModule?: ModuleConfig
  activeSection?: ModuleSection
  activeMenu?: ModuleMenuItem
  isNotificationsPage: boolean
  showExpandSecondaryNav: boolean
  unreadNotificationsCount: number
  isLoading?: boolean
  theme: ThemeMode
  onExpandSecondaryNav: () => void
  onSelectModuleRoot: () => void
  onSelectMenu: (menuId: string) => void
  onOpenSearch: () => void
  onToggleTheme: () => void
  onOpenNotifications: () => void
  onOpenProfile?: () => void
}

export function TopActionBar({
  isMobile,
  unreadNotificationsCount,
  isLoading = false,
  ...rest
}: Readonly<TopActionBarProps>) {
  const unreadBadge = formatBadgeCount(unreadNotificationsCount)

  if (isMobile) {
    return (
      <MobileTopActionBar
        tenant={rest.tenant}
        user={rest.user}
        activeModule={rest.activeModule}
        activeSection={rest.activeSection}
        activeMenu={rest.activeMenu}
        isNotificationsPage={rest.isNotificationsPage}
        unreadBadge={unreadBadge}
        isLoading={isLoading}
        onSelectModuleRoot={rest.onSelectModuleRoot}
        onSelectMenu={rest.onSelectMenu}
        onOpenSearch={rest.onOpenSearch}
        onOpenNotifications={rest.onOpenNotifications}
        onOpenProfile={rest.onOpenProfile}
      />
    )
  }

  return (
    <DesktopTopActionBar
      activeModule={rest.activeModule}
      activeMenu={rest.activeMenu}
      showExpandSecondaryNav={rest.showExpandSecondaryNav}
      unreadBadge={unreadBadge}
      isLoading={isLoading}
      theme={rest.theme}
      onExpandSecondaryNav={rest.onExpandSecondaryNav}
      onSelectModuleRoot={rest.onSelectModuleRoot}
      onOpenSearch={rest.onOpenSearch}
      onToggleTheme={rest.onToggleTheme}
      onOpenNotifications={rest.onOpenNotifications}
    />
  )
}
