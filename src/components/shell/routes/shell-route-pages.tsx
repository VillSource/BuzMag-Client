import { useTranslation } from "react-i18next"
import { localizeShellBootstrap } from "@/lib/localize-shell-bootstrap"
import "@/lib/i18n"
import * as React from "react"
import { Outlet, useLocation, useNavigate, useParams } from "@tanstack/react-router"
import { AppRealtimeBridge } from "@/components/realtime/app-realtime-bridge"
import { AppShellContainer } from "@/components/shell/containers/app-shell-container"
import { useShellChrome } from "@/components/shell/shell-chrome-context"
import { ShellChromeProvider } from "@/components/shell/shell-chrome-provider"
import { WorkspaceLoadingView } from "@/components/shell/workspace-loading-view"
import { WorkspacePlaceholder } from "@/components/shell/workspace-placeholder"
import { Empty, EmptyDescription, EmptyHeader, EmptyTitle } from "@/components/ui/empty"
import { useShellBootstrapQuery } from "@/hooks/use-shell-queries"
import { findMenuLocation, getModuleDefaultPath } from "@/lib/shell-utils"

export function RootLayout() {
  return (
    <ShellChromeProvider>
      <AppRealtimeBridge />
      <AppShellContainer>
        <Outlet />
      </AppShellContainer>
    </ShellChromeProvider>
  )
}

export function IndexRedirectPage() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { data: bootstrap } = useShellBootstrapQuery()

  React.useEffect(() => {
    if (!bootstrap) {
      return
    }
    const defaultMod =
      bootstrap.modules.find((mod) => mod.id === bootstrap.defaultModuleId) ?? bootstrap.modules[0]
    if (defaultMod) {
      void navigate({ to: getModuleDefaultPath(defaultMod), replace: true })
    }
  }, [bootstrap, navigate])

  return <WorkspaceLoadingView label={t("shell.openingDefault")} />
}

export function NotificationsRouteRedirect() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const { setDesktopNotificationsOpen } = useShellChrome()
  const bootstrapQuery = useShellBootstrapQuery()
  const bootstrap = bootstrapQuery.data

  React.useEffect(() => {
    if (!bootstrap) {
      return
    }
    setDesktopNotificationsOpen(true)
    const defaultMod =
      bootstrap.modules.find((mod) => mod.id === bootstrap.defaultModuleId) ?? bootstrap.modules[0]
    if (defaultMod) {
      void navigate({ to: getModuleDefaultPath(defaultMod), replace: true })
    }
  }, [bootstrap, navigate, setDesktopNotificationsOpen])

  return <WorkspaceLoadingView label={t("shell.openingNotifications")} />
}

export function ModuleIndexPage() {
  const { t, i18n } = useTranslation()
  const { moduleId } = useParams({ from: "/$moduleId/" })
  const location = useLocation()
  const navigate = useNavigate()
  const { data: bootstrap, isLoading } = useShellBootstrapQuery()

  const moduleConfig = React.useMemo(
    () =>
      bootstrap &&
      localizeShellBootstrap(bootstrap, i18n.resolvedLanguage ?? "en").modules.find(
        (mod) => mod.id === moduleId
      ),
    [bootstrap, moduleId, i18n.resolvedLanguage]
  )

  React.useEffect(() => {
    if (!moduleConfig || moduleConfig.fullWorkspace) {
      return
    }
    const defaultPath = getModuleDefaultPath(moduleConfig)
    if (defaultPath !== location.pathname) {
      void navigate({ to: defaultPath, replace: true })
    }
  }, [location.pathname, moduleConfig, navigate])

  if (isLoading) {
    return <WorkspaceLoadingView label={t("shell.loadingModule")} />
  }

  if (!moduleConfig) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{t("shell.moduleNotFound")}</EmptyTitle>
            <EmptyDescription>
              {t("shell.moduleUnavailable", { module: moduleId })}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  if (moduleConfig.fullWorkspace) {
    return <WorkspacePlaceholder module={moduleConfig} pathname={location.pathname} />
  }

  return null
}

export function ModuleMenuPage() {
  const { t, i18n } = useTranslation()
  const { moduleId, menuId } = useParams({ from: "/$moduleId/$menuId" })
  const location = useLocation()
  const { data: bootstrap, isLoading } = useShellBootstrapQuery()

  const moduleConfig = React.useMemo(
    () =>
      bootstrap &&
      localizeShellBootstrap(bootstrap, i18n.resolvedLanguage ?? "en").modules.find(
        (mod) => mod.id === moduleId
      ),
    [bootstrap, moduleId, i18n.resolvedLanguage]
  )

  const { section, menu } = React.useMemo(
    () => findMenuLocation(moduleConfig, menuId),
    [moduleConfig, menuId]
  )

  if (isLoading) {
    return <WorkspaceLoadingView label={t("shell.loadingView")} />
  }

  if (!moduleConfig) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyTitle>{t("shell.workspaceNotFound")}</EmptyTitle>
            <EmptyDescription>
              {t("shell.viewUnavailable", { module: moduleId, view: menuId })}
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  return (
    <WorkspacePlaceholder
      module={moduleConfig}
      section={section}
      menu={menu}
      pathname={location.pathname}
    />
  )
}
