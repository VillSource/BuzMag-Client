import type * as React from "react"
import type { ShellBootstrapData } from "@/adapters/types"
import { AppShellOverlays } from "@/components/shell/app-shell-overlays"
import { AppSplashScreen } from "@/components/shell/app-splash-screen"
import { DesktopMiniRail } from "@/components/shell/desktop-mini-rail"
import { DesktopSecondaryNav } from "@/components/shell/desktop-secondary-nav"
import { MobileBottomDock } from "@/components/shell/mobile-bottom-dock"
import { MobileSectionTabs } from "@/components/shell/mobile-section-tabs"
import { PageTransition } from "@/components/shell/page-transition"
import { TopActionBar } from "@/components/shell/top-action-bar"
import { type AppShellState, useAppShell } from "@/hooks/use-app-shell"

function AppShellWorkspacePane({
  shell,
  bootstrap,
  children,
}: {
  shell: AppShellState
  bootstrap: ShellBootstrapData
  children: React.ReactNode
}) {
  const { chrome, layout } = shell

  return (
    <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background md:rounded-l-2xl md:border-l md:shadow-sm">
      {layout.showTopBar && (
        <TopActionBar
          isMobile={shell.isMobile}
          tenant={bootstrap.tenant}
          user={bootstrap.user}
          activeModule={shell.activeModule}
          activeSection={shell.activeSection}
          activeMenu={shell.activeMenu}
          isNotificationsPage={shell.isNotificationsPage}
          showExpandSecondaryNav={layout.showExpandSecondaryNav}
          unreadNotificationsCount={shell.unreadNotificationsCount}
          isLoading={shell.navLoading.isLoading}
          theme={shell.theme}
          onExpandSecondaryNav={() => chrome.setSecondaryNavCollapsed(false)}
          onSelectModuleRoot={shell.handleSelectModuleRoot}
          onSelectMenu={shell.handleSelectActiveModuleMenu}
          onOpenSearch={() => chrome.setCommandOpen(true)}
          onToggleTheme={shell.toggleTheme}
          onOpenNotifications={() => chrome.setDesktopNotificationsOpen(true)}
          onOpenProfile={() => shell.setMobileProfileOpen(true)}
        />
      )}

      {layout.showMobileTabs && shell.activeSection && (
        <MobileSectionTabs
          section={shell.activeSection}
          activeMenuId={shell.activeMenu?.id}
          showWhenSingleItem={layout.showSingleMobileTab}
          onSelectMenu={shell.handleSelectActiveModuleMenu}
        />
      )}

      <div className="flex min-h-0 min-w-0 flex-1 overflow-hidden">
        {layout.showDesktopSecondaryNav && shell.activeModule && (
          <DesktopSecondaryNav
            module={shell.activeModule}
            activeMenuId={shell.activeMenu?.id}
            onSelectMenu={shell.handleSelectActiveModuleMenu}
            onCollapse={() => chrome.setSecondaryNavCollapsed(true)}
          />
        )}

        <main className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-background">
          <PageTransition transitionKey={shell.pageTransitionKey}>
            {children}
          </PageTransition>
        </main>
      </div>

      {layout.showMobileChrome && (
        <MobileBottomDock
          tenant={bootstrap.tenant}
          dockModules={shell.mobileDockModules}
          allModules={bootstrap.modules}
          activeModuleId={shell.activeModule?.id}
          onSelectModule={shell.handleSelectModule}
        />
      )}
    </div>
  )
}

export function AppShellContainer({
  children,
}: {
  children: React.ReactNode
}) {
  const shell = useAppShell()

  if (shell.isLoadingBootstrap || !shell.bootstrap) {
    return (
      <AppSplashScreen
        visible={shell.splash.visible}
        progress={shell.splash.progress}
        statusText={shell.splash.statusText}
      />
    )
  }

  const { bootstrap, chrome } = shell

  return (
    <div className="relative flex h-dvh w-full overflow-hidden bg-background text-foreground md:bg-muted/70 md:dark:bg-sidebar">
      {/* <RouteLoadingBar
        visible={shell.navLoading.barVisible && !shell.splash.visible}
        progress={shell.navLoading.progress}
      /> */}

      {!shell.isMobile && (
        <DesktopMiniRail
          tenant={bootstrap.tenant}
          user={bootstrap.user}
          railModules={shell.railModules}
          allModules={bootstrap.modules}
          activeModuleId={shell.activeModule?.id}
          onSelectModule={shell.handleSelectModule}
          onBrandClick={shell.handleBrandClick}
          onOpenProfile={() => shell.handleNavigateOverlayPath("/profile")}
          onSignOut={shell.handleSignOut}
        />
      )}

      <AppShellWorkspacePane shell={shell} bootstrap={bootstrap}>
        {children}
      </AppShellWorkspacePane>

      <AppShellOverlays
        isMobile={shell.isMobile}
        bootstrap={bootstrap}
        theme={shell.theme}
        notifications={shell.notifications}
        unreadNotificationsCount={shell.unreadNotificationsCount}
        isNotificationsOpen={chrome.isDesktopNotificationsOpen}
        isMobileProfileOpen={shell.isMobileProfileOpen}
        isCommandOpen={chrome.isCommandOpen}
        splash={shell.splash}
        onNotificationsOpenChange={chrome.setDesktopNotificationsOpen}
        onMobileProfileOpenChange={shell.setMobileProfileOpen}
        onCommandOpenChange={chrome.setCommandOpen}
        onToggleTheme={shell.toggleTheme}
        onOpenNotifications={() => chrome.setDesktopNotificationsOpen(true)}
        onSelectNotification={shell.handleSelectNotification}
        onMarkAllRead={shell.handleMarkAllRead}
        onNavigateOverlayPath={shell.handleNavigateOverlayPath}
        onSelectModule={shell.handleSelectModule}
        onSelectMenu={shell.handleSelectMenu}
        onSelectSearchAction={shell.handleSelectSearchAction}
        onSignOut={shell.handleSignOut}
      />
    </div>
  )
}
