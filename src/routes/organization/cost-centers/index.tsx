import { createFileRoute } from "@tanstack/react-router"
import { CostCentersRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/cost-centers/")({
  component: CostCentersRoute,
})
