import { createFileRoute } from "@tanstack/react-router"
import { WorkerDetailRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/workers/$refId")({
  component: WorkerDetailRoute,
})
