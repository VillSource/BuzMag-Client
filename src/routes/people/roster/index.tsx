import { createFileRoute } from "@tanstack/react-router"
import { RosterRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/roster/")({
  validateSearch: (search: Record<string, unknown>) => ({
    employeeId:
      typeof search.employeeId === "string" ? search.employeeId.trim() || undefined : undefined,
  }),
  component: RosterRoute,
})
