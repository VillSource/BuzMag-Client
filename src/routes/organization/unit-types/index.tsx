import { createFileRoute } from "@tanstack/react-router"
import { UnitTypesRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/unit-types/")({
  component: UnitTypesRoute,
})
