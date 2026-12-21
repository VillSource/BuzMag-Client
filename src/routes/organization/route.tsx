import { createFileRoute } from "@tanstack/react-router"
import { OrganizationLayoutRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization")({
  component: OrganizationLayoutRoute,
})
