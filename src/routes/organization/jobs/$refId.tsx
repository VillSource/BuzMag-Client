import { createFileRoute } from "@tanstack/react-router"
import { JobDetailRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/jobs/$refId")({
  component: JobDetailRoute,
})
