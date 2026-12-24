import { createFileRoute } from "@tanstack/react-router"
import { AdminUomRoute } from "@/components/admin-console/routes/admin-route-pages"

export const Route = createFileRoute("/admin-console/uom")({
  component: AdminUomRoute,
})
