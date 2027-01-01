import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/approvals/awaiting")({
  beforeLoad: () => {
    throw redirect({ to: "/approvals/inbox", replace: true })
  },
})
