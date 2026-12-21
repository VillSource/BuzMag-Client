import { createFileRoute } from "@tanstack/react-router"
import { UnitTypeDetailRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/unit-types/$refId")({
  component: UnitTypeDetailRoute,
})
