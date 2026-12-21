import { createFileRoute } from "@tanstack/react-router"
import { JobGradeDetailRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/job-grades/$refId")({
  component: JobGradeDetailRoute,
})
