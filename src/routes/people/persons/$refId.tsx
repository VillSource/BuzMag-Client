import { createFileRoute } from "@tanstack/react-router"
import { PersonDetailRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/persons/$refId")({
  component: PersonDetailRoute,
})
