import { createFileRoute } from "@tanstack/react-router"
import { AdminSessionsRoute } from "@/components/identity/routes/identity-route-pages"

export const Route = createFileRoute("/admin-console/sessions")({
  component: AdminSessionsRoute,
})
