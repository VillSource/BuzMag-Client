import { createFileRoute } from "@tanstack/react-router"
import { ReviewedTasksRoutePage } from "@/components/approvals/routes/approval-route-pages"

export const Route = createFileRoute("/approvals/reviewed")({
  component: ReviewedTasksRoutePage,
})
