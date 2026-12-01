import { Outlet, useMatch } from "@tanstack/react-router"
import { ChatWorkspaceContainer } from "@/components/chat/containers/chat-workspace-container"

export function ChatRouteLayout() {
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

export function ChatEmptyRoute() {
  return null
}
