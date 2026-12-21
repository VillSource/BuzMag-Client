import { createFileRoute } from "@tanstack/react-router"
import { JobsRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/jobs/")({
  component: JobsRoute,
})
