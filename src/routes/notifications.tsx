import { createFileRoute } from "@tanstack/react-router"
import { NotificationsRouteRedirect } from "@/components/shell/routes/shell-route-pages"

export const Route = createFileRoute("/notifications")({
  component: NotificationsRouteRedirect,
})
