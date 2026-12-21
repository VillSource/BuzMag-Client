import { createFileRoute } from "@tanstack/react-router"
import { JobFamiliesRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/job-families/")({
  component: JobFamiliesRoute,
})
