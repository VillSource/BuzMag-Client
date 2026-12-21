import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/organization/job-architecture/")({
  validateSearch: (
    search: Record<string, unknown>
  ): { tab?: "jobs" | "families" | "grades" } =>
    search.tab === "jobs" ||
    search.tab === "families" ||
    search.tab === "grades"
      ? { tab: search.tab }
      : {},
  beforeLoad: ({ search }) => {
    if (search.tab === "families") {
      throw redirect({ to: "/organization/job-families" })
    }
    if (search.tab === "grades") {
      throw redirect({ to: "/organization/job-grades" })
    }
    throw redirect({ to: "/organization/jobs" })
  },
})
