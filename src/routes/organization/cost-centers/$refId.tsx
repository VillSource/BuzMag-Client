import { createFileRoute } from "@tanstack/react-router"
import { CostCenterDetailRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/cost-centers/$refId")({
  component: CostCenterDetailRoute,
})
