import { createFileRoute } from "@tanstack/react-router"
import { MyTasksRoutePage } from "@/components/approvals/routes/approval-route-pages"

export const Route = createFileRoute("/approvals/my-tasks")({
  component: MyTasksRoutePage,
})
