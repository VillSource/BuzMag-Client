import { createFileRoute, Outlet, useMatch } from "@tanstack/react-router"
import { ChatWorkspaceContainer } from "@/components/chat/containers/chat-workspace-container"

function ChatRouteLayout() {
  const threadMatch = useMatch({
    from: "/chat/$conversationId",
    shouldThrow: false,
  })

  return (
    <>
      <ChatWorkspaceContainer
        conversationId={threadMatch?.params.conversationId}
      />
      <Outlet />
    </>
  )
}

export const Route = createFileRoute("/chat")({
  component: ChatRouteLayout,
})
