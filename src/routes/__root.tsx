import { createRootRoute } from "@tanstack/react-router"
import { RootLayout } from "@/components/shell/routes/shell-route-pages"

export const Route = createRootRoute({
  component: RootLayout,
})
