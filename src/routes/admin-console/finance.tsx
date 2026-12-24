import { createFileRoute } from "@tanstack/react-router"
import { AdminFinanceRoute } from "@/components/admin-console/routes/admin-route-pages"

export const Route = createFileRoute("/admin-console/finance")({
  component: AdminFinanceRoute,
})
