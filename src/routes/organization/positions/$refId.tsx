import { createFileRoute } from "@tanstack/react-router"
import { PositionDetailRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/positions/$refId")({
  component: PositionDetailRoute,
})
