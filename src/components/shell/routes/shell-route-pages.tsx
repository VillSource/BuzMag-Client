import * as React from "react"
import {
  Outlet,
  useLocation,
  useNavigate,
  useParams,
} from "@tanstack/react-router"
import { AppRealtimeBridge } from "@/components/realtime/app-realtime-bridge"
import { AppShellContainer } from "@/components/shell/containers/app-shell-container"
import { useShellChrome } from "@/components/shell/shell-chrome-context"
import { ShellChromeProvider } from "@/components/shell/shell-chrome-provider"
import { WorkspaceLoadingView } from "@/components/shell/workspace-loading-view"
import { WorkspacePlaceholder } from "@/components/shell/workspace-placeholder"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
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
  const navigate = useNavigate()
  const { data: bootstrap } = useShellBootstrapQuery()

  React.useEffect(() => {
    if (!bootstrap) {
      return
    }
    const defaultMod =
      bootstrap.modules.find((mod) => mod.id === bootstrap.defaultModuleId) ??
      bootstrap.modules[0]
    if (defaultMod) {
      void navigate({ to: getModuleDefaultPath(defaultMod), replace: true })
    }
  }, [bootstrap, navigate])

  return <WorkspaceLoadingView label="Opening default workspace..." />
}

export function NotificationsRouteRedirect() {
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
      bootstrap.modules.find((mod) => mod.id === bootstrap.defaultModuleId) ??
      bootstrap.modules[0]
    if (defaultMod) {
      void navigate({ to: getModuleDefaultPath(defaultMod), replace: true })
    }
  }, [bootstrap, navigate, setDesktopNotificationsOpen])

  return <WorkspaceLoadingView label="Opening notifications..." />
}

export function ModuleIndexPage() {
  const { moduleId } = useParams({ from: "/$moduleId/" })
  const location = useLocation()
  const navigate = useNavigate()
  const { data: bootstrap, isLoading } = useShellBootstrapQuery()

  const moduleConfig = React.useMemo(
    () => bootstrap?.modules.find((mod) => mod.id === moduleId),
    [bootstrap, moduleId]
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
    return <WorkspaceLoadingView label="Loading module..." />
  }

  if (!moduleConfig) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Module not found</EmptyTitle>
            <EmptyDescription>
              The module &ldquo;{moduleId}&rdquo; is not available in your
              authorized workspace.
            </EmptyDescription>
          </EmptyHeader>
        </Empty>
      </div>
    )
  }

  if (moduleConfig.fullWorkspace) {
    return (
      <WorkspacePlaceholder
        module={moduleConfig}
        pathname={location.pathname}
      />
    )
  }

  return null
}

export function ModuleMenuPage() {
  const { moduleId, menuId } = useParams({ from: "/$moduleId/$menuId" })
  const location = useLocation()
  const { data: bootstrap, isLoading } = useShellBootstrapQuery()

  const moduleConfig = React.useMemo(
    () => bootstrap?.modules.find((mod) => mod.id === moduleId),
    [bootstrap, moduleId]
  )

  const { section, menu } = React.useMemo(
    () => findMenuLocation(moduleConfig, menuId),
    [moduleConfig, menuId]
  )

  if (isLoading) {
    return <WorkspaceLoadingView label="Loading view..." />
  }

  if (!moduleConfig) {
    return (
      <div className="flex flex-1 items-center justify-center p-6">
        <Empty>
          <EmptyHeader>
            <EmptyTitle>Workspace not found</EmptyTitle>
            <EmptyDescription>
              Could not find module &ldquo;{moduleId}&rdquo; / view &ldquo;
              {menuId}&rdquo;.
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
