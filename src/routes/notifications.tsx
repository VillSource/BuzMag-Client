import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { useShellChrome } from "@/components/shell/shell-chrome-context"
import { WorkspaceLoadingView } from "@/components/shell/workspace-loading-view"
import { useShellBootstrapQuery } from "@/hooks/use-shell-queries"
import { getModuleDefaultPath } from "@/lib/shell-utils"

function NotificationsRouteRedirect() {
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

export const Route = createFileRoute("/notifications")({
  component: NotificationsRouteRedirect,
})
