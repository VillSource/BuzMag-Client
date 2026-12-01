import * as React from "react"
import { useIsFetching } from "@tanstack/react-query"
import { useLocation, useNavigate, useRouterState } from "@tanstack/react-router"
import type {
  ModuleConfig,
  NotificationItem,
  SearchActionItem,
} from "@/adapters/types"
import { ActionCommandDialog } from "@/components/shell/action-command-dialog"
import { AppSplashScreen } from "@/components/shell/app-splash-screen"
import { DesktopMiniRail } from "@/components/shell/desktop-mini-rail"
import { DesktopNotificationDrawer } from "@/components/shell/desktop-notification-drawer"
import { DesktopSecondaryNav } from "@/components/shell/desktop-secondary-nav"
import { MobileBottomDock } from "@/components/shell/mobile-bottom-dock"
import { MobileProfileDrawer } from "@/components/shell/mobile-profile-drawer"
import { MobileSectionTabs } from "@/components/shell/mobile-section-tabs"
import { PageTransition } from "@/components/shell/page-transition"
import { RouteLoadingBar } from "@/components/shell/route-loading-bar"
import { useShellChrome } from "@/components/shell/shell-chrome-context"
import { TopActionBar } from "@/components/shell/top-action-bar"
import { useTheme } from "@/components/theme-context"
import {
  useNavigationLoading,
  useSplashState,
} from "@/hooks/use-loading-progress"
import { isShellOverlayHistoryEntry } from "@/hooks/use-mobile-back-gesture"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsQuery,
  useShellBootstrapQuery,
} from "@/hooks/use-shell-queries"
import {
  findMenuLocation,
  getModuleDefaultPath,
  getModuleMenuPath,
} from "@/lib/shell-utils"

export function AppShellContainer({
  children,
}: {
  children: React.ReactNode
}) {
  const isMobile = useIsMobile()
  const location = useLocation()
  const navigate = useNavigate()
  const { theme, toggleTheme } = useTheme()
  const [isMobileProfileOpen, setMobileProfileOpen] = React.useState(false)
  const {
    isSecondaryNavCollapsed,
    setSecondaryNavCollapsed,
    isCommandOpen,
    setCommandOpen,
    isDesktopNotificationsOpen,
    setDesktopNotificationsOpen,
    isMobileImmersive,
  } = useShellChrome()

  const bootstrapQuery = useShellBootstrapQuery()
  const notificationsQuery = useNotificationsQuery()
  const markReadMutation = useMarkNotificationReadMutation()
  const markAllReadMutation = useMarkAllNotificationsReadMutation()

  const bootstrap = bootstrapQuery.data
  const notifications = React.useMemo(
    () => notificationsQuery.data ?? [],
    [notificationsQuery.data]
  )

  const unreadNotificationsCount = React.useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  )

  const pathname = location.pathname
  const isNotificationsPage = pathname === "/notifications"

  const isRouterLoading = useRouterState({
    select: (state) => state.isLoading || state.status === "pending",
  })
  const activeFetches = useIsFetching()
  const isShellReady = Boolean(bootstrap) && pathname !== "/"
  const splash = useSplashState(isShellReady)
  const navLoading = useNavigationLoading(
    pathname,
    Boolean(bootstrap) && (isRouterLoading || activeFetches > 0)
  )

  const segments = React.useMemo(
    () => pathname.split("/").filter(Boolean),
    [pathname]
  )

  const activeModule = React.useMemo(() => {
    if (!bootstrap) {
      return undefined
    }
    if (isNotificationsPage) {
      return undefined
    }
    const firstSegment = segments[0]
    if (firstSegment) {
      const matched = bootstrap.modules.find((mod) => mod.id === firstSegment)
      if (matched) {
        return matched
      }
    }
    return (
      bootstrap.modules.find((mod) => mod.id === bootstrap.defaultModuleId) ??
      bootstrap.modules[0]
    )
  }, [bootstrap, isNotificationsPage, segments])

  const activeMenuId = segments[1]

  const { section: activeSection, menu: activeMenu } = React.useMemo(
    () => findMenuLocation(activeModule, activeMenuId),
    [activeModule, activeMenuId]
  )

  const railModules = React.useMemo(() => {
    if (!bootstrap) {
      return []
    }
    const primary = bootstrap.modules.filter(
      (mod) => mod.category === "workspace" || mod.category === "pinned"
    )
    if (
      activeModule &&
      !primary.some((mod) => mod.id === activeModule.id)
    ) {
      return [...primary, activeModule]
    }
    return primary
  }, [bootstrap, activeModule])

  const mobileDockModules = React.useMemo(() => {
    if (!bootstrap) {
      return []
    }
    return bootstrap.modules
      .filter((mod) => mod.showInMobileDock)
      .sort(
        (a, b) => (a.mobileDockOrder ?? 999) - (b.mobileDockOrder ?? 999)
      )
  }, [bootstrap])

  const handleSelectModule = React.useCallback(
    (mod: ModuleConfig) => {
      if (!mod.fullWorkspace && isSecondaryNavCollapsed) {
        setSecondaryNavCollapsed(false)
      }
      void navigate({
        to: getModuleDefaultPath(mod),
        replace: isShellOverlayHistoryEntry(),
      })
    },
    [isSecondaryNavCollapsed, navigate, setSecondaryNavCollapsed]
  )

  const handleSelectMenu = React.useCallback(
    (mod: ModuleConfig, menuId: string) => {
      void navigate({
        to: getModuleMenuPath(mod, menuId),
        replace: isShellOverlayHistoryEntry(),
      })
    },
    [navigate]
  )

  const handleSelectActiveModuleMenu = React.useCallback(
    (menuId: string) => {
      if (!activeModule) {
        return
      }
      void navigate({ to: getModuleMenuPath(activeModule, menuId) })
    },
    [activeModule, navigate]
  )

  const handleBrandClick = React.useCallback(() => {
    if (!bootstrap) {
      return
    }
    const defaultMod =
      bootstrap.modules.find((mod) => mod.id === bootstrap.defaultModuleId) ??
      bootstrap.modules[0]
    if (defaultMod) {
      void navigate({ to: getModuleDefaultPath(defaultMod) })
    }
  }, [bootstrap, navigate])

  const handleOpenNotifications = React.useCallback(() => {
    setDesktopNotificationsOpen(true)
  }, [setDesktopNotificationsOpen])

  const handleSelectNotification = React.useCallback(
    (notification: NotificationItem) => {
      if (!notification.read) {
        markReadMutation.mutate(notification.id)
      }
      setDesktopNotificationsOpen(false)
      if (bootstrap && notification.moduleId) {
        const targetMod = bootstrap.modules.find(
          (mod) => mod.id === notification.moduleId
        )
        if (targetMod) {
          const targetPath = notification.menuId
            ? getModuleMenuPath(targetMod, notification.menuId)
            : getModuleDefaultPath(targetMod)
          void navigate({
            to: targetPath,
            replace: isShellOverlayHistoryEntry(),
          })
        }
      }
    },
    [bootstrap, markReadMutation, navigate, setDesktopNotificationsOpen]
  )

  const handleSelectSearchAction = React.useCallback(
    (action: SearchActionItem) => {
      if (action.actionType === "toggle-theme") {
        toggleTheme()
        return
      }
      if (action.actionType === "open-notifications") {
        handleOpenNotifications()
        return
      }
      if (action.targetPath) {
        void navigate({
          to: action.targetPath,
          replace: isShellOverlayHistoryEntry(),
        })
      }
    },
    [handleOpenNotifications, navigate, toggleTheme]
  )

  if (bootstrapQuery.isLoading || !bootstrap) {
    return (
      <AppSplashScreen
        visible={splash.visible}
        progress={splash.progress}
        statusText={splash.statusText}
      />
    )
  }

  const showDesktopSecondaryNav =
    !isMobile &&
    Boolean(activeModule) &&
    !activeModule?.fullWorkspace &&
    !isSecondaryNavCollapsed

  const showExpandSecondaryNav =
    !isMobile &&
    Boolean(activeModule) &&
    !activeModule?.fullWorkspace &&
    isSecondaryNavCollapsed

  const showMobileChrome = isMobile && !isMobileImmersive
  const showSingleMobileTab =
    activeSection?.showMobileTabsWhenSingle ??
    activeModule?.showMobileTabsWhenSingle ??
    bootstrap.uiConfig?.showMobileTabsWhenSingle ??
    false

  const showMobileTabs =
    showMobileChrome &&
    !isNotificationsPage &&
    Boolean(activeModule) &&
    !activeModule?.fullWorkspace &&
    Boolean(activeSection) &&
    (activeSection
      ? showSingleMobileTab || activeSection.items.length > 1
      : false)

  const pageTransitionKey =
    !isMobile && pathname.startsWith("/chat") ? "/chat" : pathname

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-background text-foreground md:bg-muted/70 md:dark:bg-sidebar">
      <RouteLoadingBar
        visible={navLoading.barVisible && !splash.visible}
        progress={navLoading.progress}
      />

      {!isMobile && (
        <DesktopMiniRail
          tenant={bootstrap.tenant}
          user={bootstrap.user}
          railModules={railModules}
          allModules={bootstrap.modules}
          activeModuleId={activeModule?.id}
          onSelectModule={handleSelectModule}
          onBrandClick={handleBrandClick}
        />
      )}

      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background md:rounded-l-2xl md:border-l md:shadow-sm">
        {(!isMobile || showMobileChrome) && (
          <TopActionBar
            isMobile={isMobile}
            tenant={bootstrap.tenant}
            user={bootstrap.user}
            activeModule={activeModule}
            activeSection={activeSection}
            activeMenu={activeMenu}
            isNotificationsPage={isNotificationsPage}
            showExpandSecondaryNav={showExpandSecondaryNav}
            unreadNotificationsCount={unreadNotificationsCount}
            isLoading={navLoading.isLoading}
            theme={theme}
            onExpandSecondaryNav={() => setSecondaryNavCollapsed(false)}
            onSelectModuleRoot={() => {
              if (activeModule) {
                void navigate({ to: getModuleDefaultPath(activeModule) })
              } else {
                handleBrandClick()
              }
            }}
            onSelectMenu={handleSelectActiveModuleMenu}
            onOpenSearch={() => setCommandOpen(true)}
            onToggleTheme={toggleTheme}
            onOpenNotifications={handleOpenNotifications}
            onOpenProfile={() => setMobileProfileOpen(true)}
          />
        )}

        {showMobileTabs && activeSection && (
          <MobileSectionTabs
            section={activeSection}
            activeMenuId={activeMenu?.id}
            showWhenSingleItem={showSingleMobileTab}
            onSelectMenu={handleSelectActiveModuleMenu}
          />
        )}

        <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
          {showDesktopSecondaryNav && activeModule && (
            <DesktopSecondaryNav
              module={activeModule}
              activeMenuId={activeMenu?.id}
              onSelectMenu={handleSelectActiveModuleMenu}
              onCollapse={() => setSecondaryNavCollapsed(true)}
            />
          )}

          <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
            <PageTransition transitionKey={pageTransitionKey}>
              {children}
            </PageTransition>
          </main>
        </div>

        {showMobileChrome && (
          <MobileBottomDock
            tenant={bootstrap.tenant}
            dockModules={mobileDockModules}
            allModules={bootstrap.modules}
            activeModuleId={activeModule?.id}
            onSelectModule={handleSelectModule}
          />
        )}
      </div>

      <DesktopNotificationDrawer
        open={isDesktopNotificationsOpen}
        onOpenChange={setDesktopNotificationsOpen}
        isMobile={isMobile}
        notifications={notifications}
        onSelectNotification={handleSelectNotification}
        onMarkAllRead={() => markAllReadMutation.mutate()}
      />

      {isMobile && (
        <MobileProfileDrawer
          open={isMobileProfileOpen}
          onOpenChange={setMobileProfileOpen}
          tenant={bootstrap.tenant}
          user={bootstrap.user}
          theme={theme}
          unreadNotificationsCount={unreadNotificationsCount}
          onToggleTheme={toggleTheme}
          onOpenNotifications={handleOpenNotifications}
          onNavigateToPath={(path) => {
            void navigate({
              to: path,
              replace: isShellOverlayHistoryEntry(),
            })
          }}
        />
      )}

      <ActionCommandDialog
        open={isCommandOpen}
        onOpenChange={setCommandOpen}
        isMobile={isMobile}
        modules={bootstrap.modules}
        quickActions={bootstrap.quickActions}
        onSelectModule={handleSelectModule}
        onSelectMenu={handleSelectMenu}
        onSelectAction={handleSelectSearchAction}
      />

      {splash.mounted && (
        <AppSplashScreen
          visible={splash.visible}
          progress={splash.progress}
          statusText={splash.statusText}
          brandInitial={bootstrap.tenant.brandInitial}
          title={bootstrap.tenant.name}
          subtitle={`${bootstrap.tenant.authorizedModulesCount} authorized modules`}
        />
      )}
    </div>
  )
}
