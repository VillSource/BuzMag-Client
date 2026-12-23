import { createFileRoute } from "@tanstack/react-router"
import { WorkflowRunningRoute } from "@/components/workflows/routes/workflow-route-pages"

export const Route = createFileRoute("/workflows/running/")({
  component: WorkflowRunningRoute,
})
