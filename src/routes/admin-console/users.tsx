import { createFileRoute } from "@tanstack/react-router"
import { AdminUsersRoute } from "@/components/admin-console/routes/admin-route-pages"

export const Route = createFileRoute("/admin-console/users")({
  component: AdminUsersRoute,
})
