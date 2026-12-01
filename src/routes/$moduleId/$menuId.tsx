import { createFileRoute } from "@tanstack/react-router"
import { ModuleMenuPage } from "@/components/shell/routes/shell-route-pages"

export const Route = createFileRoute("/$moduleId/$menuId")({
  component: ModuleMenuPage,
})
