import { createFileRoute } from "@tanstack/react-router"
import type { ReferenceTypesTab } from "@/components/organization/configurations/reference-types-workspace"
import { ReferenceTypesRoute } from "@/components/organization/routes/organization-route-pages"

const VALID_TABS = new Set<ReferenceTypesTab>([
  "functions",
  "categories",
  "documents",
  "delegations",
])

export const Route = createFileRoute("/organization/reference-types/")({
  validateSearch: (
    search: Record<string, unknown>
  ): { tab?: ReferenceTypesTab } =>
    typeof search.tab === "string" &&
    VALID_TABS.has(search.tab as ReferenceTypesTab)
      ? { tab: search.tab as ReferenceTypesTab }
      : {},
  component: ReferenceTypesRoute,
})
