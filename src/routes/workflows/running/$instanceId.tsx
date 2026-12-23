import { createFileRoute } from "@tanstack/react-router"
import { WorkflowInstanceExecutionRoute } from "@/components/workflows/routes/workflow-route-pages"

export const Route = createFileRoute("/workflows/running/$instanceId")({
  component: WorkflowInstanceExecutionRoute,
})
