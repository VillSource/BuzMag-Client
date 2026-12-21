import { createFileRoute } from "@tanstack/react-router"
import { PeopleLayoutRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people")({
  component: PeopleLayoutRoute,
})
