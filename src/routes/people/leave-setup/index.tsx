import { createFileRoute } from "@tanstack/react-router"
import { LeaveSetupRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/leave-setup/")({
  component: LeaveSetupRoute,
})
