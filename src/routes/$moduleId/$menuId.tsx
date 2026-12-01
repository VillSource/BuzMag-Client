import * as React from "react"
import { createFileRoute, useLocation } from "@tanstack/react-router"
import { WorkspaceLoadingView } from "@/components/shell/workspace-loading-view"
import { WorkspacePlaceholder } from "@/components/shell/workspace-placeholder"
import {
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
} from "@/components/ui/empty"
import { useShellBootstrapQuery } from "@/hooks/use-shell-queries"
import { findMenuLocation } from "@/lib/shell-utils"

function ModuleMenuPage() {
  const { moduleId, menuId } = Route.useParams()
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

export const Route = createFileRoute("/$moduleId/$menuId")({
  component: ModuleMenuPage,
})
