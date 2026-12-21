import { createFileRoute } from "@tanstack/react-router"
import { OrgUnitDetailRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/units/$refId")({
  component: OrgUnitDetailRoute,
})
