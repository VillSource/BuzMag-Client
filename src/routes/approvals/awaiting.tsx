import { createFileRoute } from "@tanstack/react-router"
import { AwaitingTasksRoutePage } from "@/components/approvals/routes/approval-route-pages"

export const Route = createFileRoute("/approvals/awaiting")({
  component: AwaitingTasksRoutePage,
})
