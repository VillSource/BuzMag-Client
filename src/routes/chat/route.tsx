import { createFileRoute } from "@tanstack/react-router"
import { ChatRouteLayout } from "@/components/chat/routes/chat-route-pages"

export const Route = createFileRoute("/chat")({
  component: ChatRouteLayout,
})
