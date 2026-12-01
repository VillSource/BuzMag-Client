import { createFileRoute } from "@tanstack/react-router"
import { ModuleIndexPage } from "@/components/shell/routes/shell-route-pages"

export const Route = createFileRoute("/$moduleId/")({
  component: ModuleIndexPage,
})
