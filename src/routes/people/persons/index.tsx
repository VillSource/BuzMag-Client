import { createFileRoute } from "@tanstack/react-router"
import { PersonsRoute } from "@/components/people/routes/people-route-pages"

export const Route = createFileRoute("/people/persons/")({
  component: PersonsRoute,
})
