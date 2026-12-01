import { Outlet, useMatch } from "@tanstack/react-router"
import { FilesWorkspaceContainer } from "@/components/files/containers/files-workspace-container"

export function FilesRouteLayout() {
  const viewMatch = useMatch({
    from: "/files/$view",
    shouldThrow: false,
  })

  return (
    <>
      <FilesWorkspaceContainer view={viewMatch?.params.view} />
      <Outlet />
    </>
  )
}

export function FilesEmptyRoute() {
  return null
}
