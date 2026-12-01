import * as React from "react"
import { Outlet, useLocation, useMatch } from "@tanstack/react-router"
import { ChatWorkspaceContainer } from "@/components/chat/containers/chat-workspace-container"

function extractMessageIdFromLocation(location: {
  search: unknown
  searchStr?: string
}): string | undefined {
  if (typeof location.search === "object" && location.search !== null) {
    const direct = (location.search as Record<string, unknown>).messageId
    if (typeof direct === "string" && direct.trim().length > 0) {
      return direct.trim()
    }
  }
  if (typeof location.searchStr === "string" && location.searchStr.length > 0) {
    const fromStr = new URLSearchParams(location.searchStr).get("messageId")
    if (fromStr && fromStr.trim().length > 0) {
      return fromStr.trim()
    }
  }
  return undefined
}

export function ChatRouteLayout() {
  const threadMatch = useMatch({
    from: "/chat/$conversationId",
    shouldThrow: false,
  })
  const location = useLocation()

  const highlightedMessageId = React.useMemo(
    () => extractMessageIdFromLocation(location),
    [location]
  )

  return (
    <>
      <ChatWorkspaceContainer
        conversationId={threadMatch?.params.conversationId}
        highlightedMessageId={highlightedMessageId}
      />
      <Outlet />
    </>
  )
}

export function ChatEmptyRoute() {
  return null
}
