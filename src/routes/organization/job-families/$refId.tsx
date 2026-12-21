import { createFileRoute } from "@tanstack/react-router"
import { JobFamilyDetailRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/job-families/$refId")({
  component: JobFamilyDetailRoute,
})
