import { createFileRoute } from "@tanstack/react-router"
import { FilesRouteLayout } from "@/components/files/routes/files-route-pages"

export const Route = createFileRoute("/files")({
  component: FilesRouteLayout,
})
