import { createFileRoute } from "@tanstack/react-router"
import { AdminHolidayCalendarsRoute } from "@/components/admin-console/routes/admin-route-pages"

export const Route = createFileRoute("/admin-console/holiday-calendars")({
  component: AdminHolidayCalendarsRoute,
})
