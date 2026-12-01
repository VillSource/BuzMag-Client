import { createFileRoute } from "@tanstack/react-router"

function ChatIndexRoute() {
  return null
}

export const Route = createFileRoute("/chat/")({
  component: ChatIndexRoute,
})
