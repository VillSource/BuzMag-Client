import { createFileRoute } from "@tanstack/react-router"
import { AdminRolesRoute } from "@/components/identity/routes/identity-route-pages"

export const Route = createFileRoute("/admin-console/roles")({
  component: AdminRolesRoute,
})
