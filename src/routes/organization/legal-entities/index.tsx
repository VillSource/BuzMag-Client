import { createFileRoute } from "@tanstack/react-router"
import { LegalEntitiesRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/legal-entities/")({
  component: LegalEntitiesRoute,
})
