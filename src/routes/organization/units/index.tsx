import { createFileRoute, redirect } from "@tanstack/react-router"
import { OrgUnitsRoute } from "@/components/organization/routes/organization-route-pages"

export const Route = createFileRoute("/organization/units/")({
  validateSearch: (
    search: Record<string, unknown>
  ): { tab?: "units" | "types" } =>
    search.tab === "types" || search.tab === "units"
      ? { tab: search.tab }
      : {},
  beforeLoad: ({ search }) => {
    if (search.tab === "types") {
      throw redirect({ to: "/organization/unit-types" })
    }
  },
  component: OrgUnitsRoute,
})
