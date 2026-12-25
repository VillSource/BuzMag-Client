import { createFileRoute } from "@tanstack/react-router"
import { AdminTimeZonesRoute } from "@/components/admin-console/routes/admin-route-pages"

export const Route = createFileRoute("/admin-console/time-zones")({
  component: AdminTimeZonesRoute,
})
