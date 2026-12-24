import { createFileRoute } from "@tanstack/react-router"
import { AdminGeographyRoute } from "@/components/admin-console/routes/admin-route-pages"

export const Route = createFileRoute("/admin-console/geography")({
  component: AdminGeographyRoute,
})
