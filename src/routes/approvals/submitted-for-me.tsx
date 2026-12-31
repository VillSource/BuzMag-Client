import { createFileRoute } from "@tanstack/react-router"
import { SubmittedForMeRoutePage } from "@/components/approvals/routes/approval-route-pages"

export const Route = createFileRoute("/approvals/submitted-for-me")({
  component: SubmittedForMeRoutePage,
})
