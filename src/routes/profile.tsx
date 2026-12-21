import { createFileRoute } from "@tanstack/react-router"
import { ProfileRoutePage } from "@/components/profile/routes/profile-route-page"

export const Route = createFileRoute("/profile")({
  component: ProfileRoutePage,
})
