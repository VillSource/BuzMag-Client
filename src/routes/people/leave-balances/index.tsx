import { createFileRoute } from "@tanstack/react-router"
import { LeaveBalancesRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/leave-balances/")({
  validateSearch: (search: Record<string, unknown>) => ({
    employeeId:
      typeof search.employeeId === "string" ? search.employeeId : undefined,
    year: typeof search.year === "number" ? search.year : undefined,
  }),
  component: LeaveBalancesRoute,
})
