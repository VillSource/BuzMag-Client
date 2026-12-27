import { createFileRoute } from "@tanstack/react-router"
import { ApprovalsLayoutRoute } from "@/components/approvals/routes/approval-route-pages"

export const Route = createFileRoute("/approvals")({
  component: ApprovalsLayoutRoute,
})
