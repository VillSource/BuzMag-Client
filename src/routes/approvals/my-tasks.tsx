import { createFileRoute, redirect } from "@tanstack/react-router"

export const Route = createFileRoute("/approvals/my-tasks")({
  beforeLoad: () => {
    throw redirect({ to: "/approvals/sent", replace: true })
  },
})
