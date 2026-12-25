import { createFileRoute } from "@tanstack/react-router"
import { ShiftsSchedulesRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/shifts-schedules/")({
  component: ShiftsSchedulesRoute,
})
