import * as React from "react"
import { useIsFetching } from "@tanstack/react-query"
import { useLocation, useRouterState } from "@tanstack/react-router"
import type { ShellBootstrapData, UserProfile } from "@/adapters/types"
import { useShellChrome } from "@/components/shell/shell-chrome-context"
import { useTheme } from "@/components/theme-context"
import {
  useNavigationLoading,
  useSplashState,
} from "@/hooks/use-loading-progress"
import { useIsMobile } from "@/hooks/use-mobile"
import { useShellNavigation } from "@/hooks/use-shell-navigation"
import {
  useMarkAllNotificationsReadMutation,
  useNotificationsQuery,
  useShellBootstrapQuery,
} from "@/hooks/use-shell-queries"
import {
  computeMobileDockModules,
  computeRailModules,
  computeShellLayoutFlags,
  resolveActiveModule,
} from "@/lib/app-shell-helpers"
import { useAuth } from "@/lib/auth/auth-context"
import { findMenuLocation } from "@/lib/shell-utils"

function resolveShellBootstrap(
  data: ShellBootstrapData | undefined,
  userProfile: UserProfile | null
): ShellBootstrapData | undefined {
  if (!data || !userProfile) {
    return data
  }
  return { ...data, user: userProfile }
}

function resolvePageTransitionKey(
  isMobile: boolean,
  pathname: string,
  activeModule?: { id: string; fullWorkspace?: boolean; routePath?: string }
) {
  if (!isMobile && activeModule?.fullWorkspace) {
    return activeModule.routePath ?? `/${activeModule.id}`
  }
  return pathname
}

export function useAppShell() {
  const isMobile = useIsMobile()
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const { userProfile, signOut } = useAuth()
  const [isMobileProfileOpen, setMobileProfileOpen] = React.useState(false)
  const chrome = useShellChrome()

  const bootstrapQuery = useShellBootstrapQuery()
  const notificationsQuery = useNotificationsQuery()
  const markAllReadMutation = useMarkAllNotificationsReadMutation()

  const bootstrap = React.useMemo(
    () => resolveShellBootstrap(bootstrapQuery.data, userProfile),
    [bootstrapQuery.data, userProfile]
  )
  const notifications = React.useMemo(
    () => notificationsQuery.data ?? [],
    [notificationsQuery.data]
  )
  const unreadNotificationsCount = React.useMemo(
    () => notifications.filter((item) => !item.read).length,
    [notifications]
  )

  const pathname = location.pathname
  const isNotificationsPage = pathname === "/notifications"
  const isRouterLoading = useRouterState({
    select: (state) => state.isLoading || state.status === "pending",
  })
  const activeFetches = useIsFetching()
  const splash = useSplashState(Boolean(bootstrap) && pathname !== "/")
  const navLoading = useNavigationLoading(
    pathname,
    Boolean(bootstrap) && (isRouterLoading || activeFetches > 0)
  )

  const segments = React.useMemo(
    () => pathname.split("/").filter(Boolean),
    [pathname]
  )
  const activeModule = React.useMemo(
    () => resolveActiveModule(bootstrap, isNotificationsPage, segments[0]),
    [bootstrap, isNotificationsPage, segments]
  )
  const { section: activeSection, menu: activeMenu } = React.useMemo(
    () => findMenuLocation(activeModule, segments[1]),
    [activeModule, segments]
  )

  const railModules = React.useMemo(
    () => (bootstrap ? computeRailModules(bootstrap.modules, activeModule) : []),
    [bootstrap, activeModule]
  )
  const mobileDockModules = React.useMemo(
    () => (bootstrap ? computeMobileDockModules(bootstrap.modules) : []),
    [bootstrap]
  )

  const actions = useShellNavigation({
    bootstrap,
    activeModule,
    chrome,
    toggleTheme,
  })

  const layout = computeShellLayoutFlags({
    isMobile,
    isMobileImmersive: chrome.isMobileImmersive,
    isNotificationsPage,
    isSecondaryNavCollapsed: chrome.isSecondaryNavCollapsed,
    activeModule,
    activeSection,
    bootstrap,
  })

  const pageTransitionKey = resolvePageTransitionKey(isMobile, pathname, activeModule)

  return {
    isMobile,
    theme,
    toggleTheme,
    bootstrap,
    isLoadingBootstrap: bootstrapQuery.isLoading,
    notifications,
    unreadNotificationsCount,
    isNotificationsPage,
    splash,
    navLoading,
    activeModule,
    activeSection,
    activeMenu,
    railModules,
    mobileDockModules,
    isMobileProfileOpen,
    setMobileProfileOpen,
    chrome,
    layout,
    pageTransitionKey,
    ...actions,
    handleMarkAllRead: () => markAllReadMutation.mutate(),
    handleSignOut: () => {
      setMobileProfileOpen(false)
      void signOut()
    },
  }
}

export type AppShellState = ReturnType<typeof useAppShell>
