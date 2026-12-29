import { createFileRoute } from "@tanstack/react-router"
import { LeaveBalancesRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/leave-balances/")({
  validateSearch: (search: Record<string, unknown>) => ({
    employeeId:
      typeof search.employeeId === "string" ? search.employeeId.trim() || undefined : undefined,
    year:
      typeof search.year === "number" && Number.isSafeInteger(search.year) && search.year > 0
        ? search.year
        : undefined,
  }),
  component: LeaveBalancesRoute,
})
