import * as React from "react"
import { createFileRoute, useLocation, useNavigate } from "@tanstack/react-router"
import { WorkspaceLoadingView } from "@/components/shell/workspace-loading-view"
import { WorkspacePlaceholder } from "@/components/shell/workspace-placeholder"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { useShellBootstrapQuery } from "@/hooks/use-shell-queries"
import { getModuleDefaultPath } from "@/lib/shell-utils"

function ModuleIndexPage() {
  const { moduleId } = Route.useParams()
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

export const Route = createFileRoute("/$moduleId/")({
  component: ModuleIndexPage,
})
