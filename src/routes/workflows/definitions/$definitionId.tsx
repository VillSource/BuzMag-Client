import { createFileRoute } from "@tanstack/react-router"
import { WorkflowStudioRoute } from "@/components/workflows/routes/workflow-route-pages"

export const Route = createFileRoute("/workflows/definitions/$definitionId")({
  component: WorkflowStudioRoute,
})
