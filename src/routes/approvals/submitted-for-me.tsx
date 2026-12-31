import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/approvals/submitted-for-me")({
  beforeLoad: () => {
    throw redirect({ to: "/approvals/delegated", replace: true })
  },
})
