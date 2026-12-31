import { isApprovalListId } from "@/lib/approvals/approval-types"
import * as React from "react"
import { useTranslation } from "react-i18next"
import { localizeShellBootstrap } from "@/lib/localize-shell-bootstrap"
import { useIsFetching } from "@tanstack/react-query"
import { useLocation, useRouterState } from "@tanstack/react-router"
import type { ModuleConfig, ShellBootstrapData, UserProfile } from "@/adapters/types"
import { useShellChrome } from "@/components/shell/shell-chrome-context"
import { useTheme } from "@/components/theme-context"
import { useAwaitingApprovalCountQuery } from "@/hooks/use-approval-queries"
import { useMyChannelsQuery } from "@/hooks/use-chat-queries"
import { useNavigationLoading, useSplashState } from "@/hooks/use-loading-progress"
import { useIsMobile } from "@/hooks/use-mobile"
import { useShellNavigation } from "@/hooks/use-shell-navigation"
import {
  useMarkAllNotificationsReadMutation,
  useNotificationsQuery,
  useShellBootstrapQuery,
  useUnreadNotificationsCountQuery,
} from "@/hooks/use-shell-queries"
import {
  computeMobileDockModules,
  computeRailModules,
  computeShellLayoutFlags,
  resolveActiveModule,
} from "@/lib/app-shell-helpers"
import { useAuth } from "@/lib/auth/auth-context"
import { findMenuLocation } from "@/lib/shell-utils"

function patchModuleBadges(
  mod: ModuleConfig,
  chatUnreadCount: number,
  awaitingApprovalsCount: number
): ModuleConfig {
  if (mod.id === "chat") {
    return {
      ...mod,
      badgeCount: chatUnreadCount > 0 ? chatUnreadCount : undefined,
    }
  }
  if (mod.id === "approvals") {
    const badgeCount = awaitingApprovalsCount > 0 ? awaitingApprovalsCount : undefined
    return {
      ...mod,
      badgeCount,
      sections: mod.sections.map((section) => ({
        ...section,
        items: section.items.map((item) =>
          item.id === "awaiting" ? { ...item, badgeCount } : item
        ),
      })),
    }
  }
  return mod
}

function resolveShellBootstrap(
  data: ShellBootstrapData | undefined,
  userProfile: UserProfile | null,
  badges: { chatUnreadCount: number; awaitingApprovalsCount: number }
): ShellBootstrapData | undefined {
  if (!data) {
    return undefined
  }
  return {
    ...data,
    user: userProfile ?? data.user,
    modules: data.modules.map((mod) =>
      patchModuleBadges(mod, badges.chatUnreadCount, badges.awaitingApprovalsCount)
    ),
  }
}

function useShellDataQueries(userProfile: UserProfile | null) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage ?? "en"
  const bootstrapQuery = useShellBootstrapQuery()
  const notificationsQuery = useNotificationsQuery()
  const unreadCountQuery = useUnreadNotificationsCountQuery()
  const myChannelsQuery = useMyChannelsQuery()
  const awaitingApprovalsQuery = useAwaitingApprovalCountQuery()
  const markAllReadMutation = useMarkAllNotificationsReadMutation()

  const chatUnreadCount = React.useMemo(
    () => (myChannelsQuery.data ?? []).reduce((sum, ch) => sum + ch.unreadCount, 0),
    [myChannelsQuery.data]
  )
  const awaitingApprovalsCount = awaitingApprovalsQuery.data ?? 0
  const bootstrap = React.useMemo(
    () =>
      resolveShellBootstrap(
        bootstrapQuery.data && localizeShellBootstrap(bootstrapQuery.data, language),
        userProfile,
        {
          chatUnreadCount,
          awaitingApprovalsCount,
        }
      ),
    [awaitingApprovalsCount, bootstrapQuery.data, chatUnreadCount, userProfile, language]
  )
  const notifications = React.useMemo(
    () => notificationsQuery.data ?? [],
    [notificationsQuery.data]
  )
  const unreadNotificationsCount = React.useMemo(
    () => unreadCountQuery.data ?? notifications.filter((item) => !item.read).length,
    [notifications, unreadCountQuery.data]
  )

  return {
    bootstrap,
    isLoadingBootstrap: bootstrapQuery.isLoading,
    notifications,
    unreadNotificationsCount,
    markAllReadMutation,
  }
}

function resolveMenuId(segments: string[], search: { from?: unknown }) {
  if (segments[0] === "approvals" && segments[1] === "tasks" && segments[2]) {
    return isApprovalListId(search.from) ? search.from : "awaiting"
  }
  return segments[1]
}

export function useAppShell() {
  const isMobile = useIsMobile()
  const location = useLocation()
  const { theme, toggleTheme } = useTheme()
  const { userProfile, signOut } = useAuth()
  const [isMobileProfileOpen, setMobileProfileOpen] = React.useState(false)
  const chrome = useShellChrome()
  const data = useShellDataQueries(userProfile)

  const pathname = location.pathname
  const isNotificationsPage = pathname === "/notifications"
  const isRouterLoading = useRouterState({
    select: (state) => state.isLoading || state.status === "pending",
  })
  const activeFetches = useIsFetching()
  const splash = useSplashState(Boolean(data.bootstrap) && pathname !== "/")
  const navLoading = useNavigationLoading(
    pathname,
    Boolean(data.bootstrap) && (isRouterLoading || activeFetches > 0)
  )

  const segments = React.useMemo(() => pathname.split("/").filter(Boolean), [pathname])
  const activeModule = React.useMemo(
    () => resolveActiveModule(data.bootstrap, isNotificationsPage, segments[0]),
    [data.bootstrap, isNotificationsPage, segments]
  )
  const menuId = resolveMenuId(segments, location.search)
  const { section: activeSection, menu: activeMenu } = React.useMemo(
    () => findMenuLocation(activeModule, menuId),
    [activeModule, menuId]
  )
  const railModules = React.useMemo(
    () => (data.bootstrap ? computeRailModules(data.bootstrap.modules, activeModule) : []),
    [data.bootstrap, activeModule]
  )
  const mobileDockModules = React.useMemo(
    () => (data.bootstrap ? computeMobileDockModules(data.bootstrap.modules) : []),
    [data.bootstrap]
  )

  const actions = useShellNavigation({
    bootstrap: data.bootstrap,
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
    bootstrap: data.bootstrap,
  })

  return {
    isMobile,
    theme,
    toggleTheme,
    bootstrap: data.bootstrap,
    isLoadingBootstrap: data.isLoadingBootstrap,
    notifications: data.notifications,
    unreadNotificationsCount: data.unreadNotificationsCount,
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
    ...actions,
    handleMarkAllRead: () => data.markAllReadMutation.mutate(),
    handleSignOut: () => {
      setMobileProfileOpen(false)
      void signOut()
    },
  }
}

export type AppShellState = ReturnType<typeof useAppShell>
