import { createFileRoute } from "@tanstack/react-router"
import { WorkflowLabelsRoute } from "@/components/workflows/routes/workflow-route-pages"

export const Route = createFileRoute("/workflows/labels/")({
  component: WorkflowLabelsRoute,
})
