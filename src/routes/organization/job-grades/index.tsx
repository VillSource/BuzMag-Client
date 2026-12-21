import { createFileRoute } from "@tanstack/react-router"
import { JobGradesRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/job-grades/")({
  component: JobGradesRoute,
})
