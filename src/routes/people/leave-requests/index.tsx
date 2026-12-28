import { createFileRoute } from "@tanstack/react-router"
import { LeaveRequestsRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/leave-requests/")({
  validateSearch: (search: Record<string, unknown>) => ({
    employeeId:
      typeof search.employeeId === "string" ? search.employeeId.trim() || undefined : undefined,
    status: typeof search.status === "string" ? search.status.trim() || undefined : undefined,
  }),
  component: LeaveRequestsRoute,
})
