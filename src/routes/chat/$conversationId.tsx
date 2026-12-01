import { createFileRoute } from "@tanstack/react-router"

function ChatConversationRoute() {
  return null
}

export const Route = createFileRoute("/chat/$conversationId")({
  component: ChatConversationRoute,
})
