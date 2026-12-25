import { createFileRoute } from "@tanstack/react-router"
import { LeaveRequestsRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/leave-requests/")({
  validateSearch: (search: Record<string, unknown>) => ({
    employeeId:
      typeof search.employeeId === "string" ? search.employeeId : undefined,
    status: typeof search.status === "string" ? search.status : undefined,
  }),
  component: LeaveRequestsRoute,
})
