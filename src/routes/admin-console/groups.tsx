import { createFileRoute } from "@tanstack/react-router"
import { AdminGroupsRoute } from "@/components/identity/routes/identity-route-pages"

export const Route = createFileRoute("/admin-console/groups")({
  component: AdminGroupsRoute,
})
