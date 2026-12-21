import { createFileRoute } from "@tanstack/react-router"
import { PositionsRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/positions/")({
  validateSearch: (
    search: Record<string, unknown>
  ): { tab?: "directory" | "vacancies" } =>
    search.tab === "vacancies" || search.tab === "directory"
      ? { tab: search.tab }
      : {},
  component: PositionsRoute,
})
