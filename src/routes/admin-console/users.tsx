import { createFileRoute } from "@tanstack/react-router"
import { AdminUsersRoute } from "@/components/identity/routes/identity-route-pages"

export const Route = createFileRoute("/admin-console/users")({
  component: AdminUsersRoute,
})
