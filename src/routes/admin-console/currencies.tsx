import { createFileRoute } from "@tanstack/react-router"
import { AdminCurrenciesRoute } from "@/components/admin-console/routes/admin-route-pages"

export const Route = createFileRoute("/admin-console/currencies")({
  component: AdminCurrenciesRoute,
})
