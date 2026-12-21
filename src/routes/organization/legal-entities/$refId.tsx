import { createFileRoute } from "@tanstack/react-router"
import { LegalEntityDetailRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/legal-entities/$refId")({
  component: LegalEntityDetailRoute,
})
