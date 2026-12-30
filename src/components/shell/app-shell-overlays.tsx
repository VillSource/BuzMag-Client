import { useTranslation } from "react-i18next"
import type {
  ModuleConfig,
  NotificationItem,
  SearchActionItem,
  ShellBootstrapData,
} from "@/adapters/types"
import { ActionCommandDialog } from "@/components/shell/action-command-dialog"
import { AppSplashScreen } from "@/components/shell/app-splash-screen"
import { DesktopNotificationDrawer } from "@/components/shell/desktop-notification-drawer"
import { MobileProfileDrawer } from "@/components/shell/mobile-profile-drawer"
import type { ThemeMode } from "@/components/theme-context"

export interface AppShellOverlaysProps {
  isMobile: boolean
  bootstrap: ShellBootstrapData
  theme: ThemeMode
  notifications: NotificationItem[]
  unreadNotificationsCount: number
  isNotificationsOpen: boolean
  isMobileProfileOpen: boolean
  isCommandOpen: boolean
  splash: {
    mounted: boolean
    visible: boolean
    progress: number
    statusText: string
  }
  onNotificationsOpenChange: (open: boolean) => void
  onMobileProfileOpenChange: (open: boolean) => void
  onCommandOpenChange: (open: boolean) => void
  onToggleTheme: () => void
  onOpenNotifications: () => void
  onSelectNotification: (notification: NotificationItem) => void
  onMarkAllRead: () => void
  onNavigateOverlayPath: (path: string) => void
  onSelectModule: (module: ModuleConfig) => void
  onSelectMenu: (module: ModuleConfig, menuId: string) => void
  onSelectSearchAction: (action: SearchActionItem) => void
  onSignOut: () => void
}

export function AppShellOverlays({
  isMobile,
  bootstrap,
  theme,
  notifications,
  unreadNotificationsCount,
  isNotificationsOpen,
  isMobileProfileOpen,
  isCommandOpen,
  splash,
  onNotificationsOpenChange,
  onMobileProfileOpenChange,
  onCommandOpenChange,
  onToggleTheme,
  onOpenNotifications,
  onSelectNotification,
  onMarkAllRead,
  onNavigateOverlayPath,
  onSelectModule,
  onSelectMenu,
  onSelectSearchAction,
  onSignOut,
}: Readonly<AppShellOverlaysProps>) {
  const { t } = useTranslation()
  return (
    <>
      <DesktopNotificationDrawer
        open={isNotificationsOpen}
        onOpenChange={onNotificationsOpenChange}
        isMobile={isMobile}
        notifications={notifications}
        onSelectNotification={onSelectNotification}
        onMarkAllRead={onMarkAllRead}
      />

      {isMobile && (
        <MobileProfileDrawer
          open={isMobileProfileOpen}
          onOpenChange={onMobileProfileOpenChange}
          tenant={bootstrap.tenant}
          user={bootstrap.user}
          theme={theme}
          unreadNotificationsCount={unreadNotificationsCount}
          onToggleTheme={onToggleTheme}
          onOpenNotifications={onOpenNotifications}
          onNavigateToPath={onNavigateOverlayPath}
          onSignOut={onSignOut}
        />
      )}

      <ActionCommandDialog
        open={isCommandOpen}
        onOpenChange={onCommandOpenChange}
        isMobile={isMobile}
        modules={bootstrap.modules}
        quickActions={bootstrap.quickActions}
        onSelectModule={onSelectModule}
        onSelectMenu={onSelectMenu}
        onSelectAction={onSelectSearchAction}
      />

      {splash.mounted && (
        <AppSplashScreen
          visible={splash.visible}
          progress={splash.progress}
          statusText={splash.statusText}
          tenantId={bootstrap.tenant.id}
          title={bootstrap.tenant.name}
          subtitle={t("shell.authorizedModules", {
            count: bootstrap.tenant.authorizedModulesCount,
          })}
        />
      )}
    </>
  )
}
