import { createFileRoute } from "@tanstack/react-router"
import { AdminRolesRoute } from "@/components/admin-console/routes/admin-route-pages"

export const Route = createFileRoute("/admin-console/roles")({
  component: AdminRolesRoute,
})
