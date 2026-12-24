import { createFileRoute } from "@tanstack/react-router"
import { AdminGroupsRoute } from "@/components/admin-console/routes/admin-route-pages"

export const Route = createFileRoute("/admin-console/groups")({
  component: AdminGroupsRoute,
})
