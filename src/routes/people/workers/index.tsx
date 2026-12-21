import { createFileRoute } from "@tanstack/react-router"
import { WorkersRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/workers/")({
  validateSearch: (
    search: Record<string, unknown>
  ): { hirePersonRefId?: string } =>
    typeof search.hirePersonRefId === "string" && search.hirePersonRefId.trim()
      ? { hirePersonRefId: search.hirePersonRefId.trim() }
      : {},
  component: WorkersRoute,
})
