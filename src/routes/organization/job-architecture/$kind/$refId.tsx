import { createFileRoute } from "@tanstack/react-router"
import { JobArchitectureDetailRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute(
  "/organization/job-architecture/$kind/$refId"
)({
  component: JobArchitectureDetailRoute,
})
