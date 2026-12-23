import { createFileRoute } from "@tanstack/react-router"
import { WorkflowDefinitionsRoute } from "@/components/workflows/routes/workflow-route-pages"

export const Route = createFileRoute("/workflows/definitions/")({
  component: WorkflowDefinitionsRoute,
})
