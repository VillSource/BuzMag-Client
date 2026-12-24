import { createFileRoute } from "@tanstack/react-router"
import { AdminSessionsRoute } from "@/components/admin-console/routes/admin-route-pages"

export const Route = createFileRoute("/admin-console/sessions")({
  component: AdminSessionsRoute,
})
