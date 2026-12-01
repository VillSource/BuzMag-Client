import { createFileRoute } from "@tanstack/react-router"
import { ChatEmptyRoute } from "@/components/chat/routes/chat-route-pages"

export const Route = createFileRoute("/chat/$conversationId")({
  component: ChatEmptyRoute,
})
