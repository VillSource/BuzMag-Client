import { createFileRoute } from "@tanstack/react-router"
import { IndexRedirectPage } from "@/components/shell/routes/shell-route-pages"

export const Route = createFileRoute("/")({
  component: IndexRedirectPage,
})
