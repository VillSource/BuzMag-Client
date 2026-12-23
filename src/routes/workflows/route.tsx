import { createFileRoute } from "@tanstack/react-router"
import { WorkflowsLayoutRoute } from "@/components/workflows/routes/workflow-route-pages"

export const Route = createFileRoute("/workflows")({
  component: WorkflowsLayoutRoute,
})
