import * as React from "react"
import { useMatch, useNavigate } from "@tanstack/react-router"
import { useChatRealtimeSync } from "@/hooks/use-chat-realtime-sync"
import { useNotificationsRealtimeListener } from "@/hooks/use-notifications-queries"
import { useAuth } from "@/lib/auth"
import {
  usePresenceRealtimeListener,
  useTypingRealtimeListener,
} from "@/lib/realtime"

/**
 * Global SignalR listener bridge mounted once inside RootLayout so presence,
 * typing indicators, notifications, and chat channel/message caches stay in
 * sync across every workspace route.
 */
export function AppRealtimeBridge() {
  const { userProfile } = useAuth()
  const navigate = useNavigate()
  const chatMatch = useMatch({
    from: "/chat/$conversationId",
    shouldThrow: false,
  })

  const currentUserId = userProfile?.id ?? ""
  const activeChannelId = chatMatch?.params.conversationId

  const handleRemovedFromActiveChannel = React.useCallback(() => {
    void navigate({ to: "/chat" })
  }, [navigate])

  usePresenceRealtimeListener()
  useTypingRealtimeListener(currentUserId)
  useNotificationsRealtimeListener()
  useChatRealtimeSync({
    currentUserId,
    activeChannelId,
    onRemovedFromActiveChannel: handleRemovedFromActiveChannel,
  })

  return null
}
