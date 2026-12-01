import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import type {
  ModuleConfig,
  NotificationItem,
  SearchActionItem,
  ShellBootstrapData,
} from "@/adapters/types"
import type { ShellChromeContextValue } from "@/components/shell/shell-chrome-context"
import { isShellOverlayHistoryEntry } from "@/hooks/use-mobile-back-gesture"
import { useMarkNotificationReadMutation } from "@/hooks/use-shell-queries"
import { getModuleDefaultPath, getModuleMenuPath } from "@/lib/shell-utils"

interface UseShellNavigationOptions {
  bootstrap?: ShellBootstrapData
  activeModule?: ModuleConfig
  chrome: ShellChromeContextValue
  toggleTheme: () => void
}

function resolveNotificationPath(
  bootstrap: ShellBootstrapData | undefined,
  notification: NotificationItem
) {
  if (!bootstrap || !notification.moduleId) {
    return undefined
  }
  const targetMod = bootstrap.modules.find(
    (mod) => mod.id === notification.moduleId
  )
  if (!targetMod) {
    return undefined
  }
  return notification.menuId
    ? getModuleMenuPath(targetMod, notification.menuId)
    : getModuleDefaultPath(targetMod)
}

export function useShellNavigation({
  bootstrap,
  activeModule,
  chrome,
  toggleTheme,
}: UseShellNavigationOptions) {
  const navigate = useNavigate()
  const markReadMutation = useMarkNotificationReadMutation()

  const handleSelectModule = React.useCallback(
    (mod: ModuleConfig) => {
      if (!mod.fullWorkspace && chrome.isSecondaryNavCollapsed) {
        chrome.setSecondaryNavCollapsed(false)
      }
      void navigate({
        to: getModuleDefaultPath(mod),
        replace: isShellOverlayHistoryEntry(),
      })
    },
    [chrome, navigate]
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
      if (activeModule) {
        void navigate({ to: getModuleMenuPath(activeModule, menuId) })
      }
    },
    [activeModule, navigate]
  )

  const handleBrandClick = React.useCallback(() => {
    const defaultMod = bootstrap
      ? (bootstrap.modules.find((m) => m.id === bootstrap.defaultModuleId) ??
        bootstrap.modules[0])
      : undefined
    if (defaultMod) {
      void navigate({ to: getModuleDefaultPath(defaultMod) })
    }
  }, [bootstrap, navigate])

  const handleSelectNotification = React.useCallback(
    (notification: NotificationItem) => {
      if (!notification.read) {
        markReadMutation.mutate(notification.id)
      }
      chrome.setDesktopNotificationsOpen(false)
      const targetPath = resolveNotificationPath(bootstrap, notification)
      if (targetPath) {
        void navigate({ to: targetPath, replace: isShellOverlayHistoryEntry() })
      }
    },
    [bootstrap, chrome, markReadMutation, navigate]
  )

  const handleSelectSearchAction = React.useCallback(
    (action: SearchActionItem) => {
      if (action.actionType === "toggle-theme") {
        toggleTheme()
      } else if (action.actionType === "open-notifications") {
        chrome.setDesktopNotificationsOpen(true)
      } else if (action.targetPath) {
        void navigate({
          to: action.targetPath,
          replace: isShellOverlayHistoryEntry(),
        })
      }
    },
    [chrome, navigate, toggleTheme]
  )

  const handleNavigateOverlayPath = React.useCallback(
    (path: string) => {
      void navigate({ to: path, replace: isShellOverlayHistoryEntry() })
    },
    [navigate]
  )

  const handleSelectModuleRoot = React.useCallback(() => {
    if (activeModule) {
      void navigate({ to: getModuleDefaultPath(activeModule) })
    } else {
      handleBrandClick()
    }
  }, [activeModule, handleBrandClick, navigate])

  return {
    handleSelectModule,
    handleSelectMenu,
    handleSelectActiveModuleMenu,
    handleBrandClick,
    handleSelectModuleRoot,
    handleSelectNotification,
    handleSelectSearchAction,
    handleNavigateOverlayPath,
  }
}
