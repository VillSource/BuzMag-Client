import * as React from "react"
import { createFileRoute, useNavigate } from "@tanstack/react-router"
import { WorkspaceLoadingView } from "@/components/shell/workspace-loading-view"
import { useShellBootstrapQuery } from "@/hooks/use-shell-queries"
import { getModuleDefaultPath } from "@/lib/shell-utils"

function IndexRedirectPage() {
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

export const Route = createFileRoute("/")({
  component: IndexRedirectPage,
})
