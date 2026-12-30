import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate, useRouter } from "@tanstack/react-router"
import { useMarkChatChannelReadMutation } from "@/hooks/use-chat-mutations"
import { useActiveChannelActions } from "@/hooks/use-chat-workspace-actions"
import { usePendingConversationSwitch } from "@/hooks/use-chat-workspace-switch"
import {
  useChannelDetailQuery,
  useChannelMessagesThread,
  useMyChannelsQuery,
} from "@/hooks/use-chat-queries"
import { useTenantUsersDirectory } from "@/hooks/use-chat-users"
import { formatTypingUsersLabel, resolveChannelConversation } from "@/lib/chat/chat-formatters"
import type { NormalizedChatChannel, ResolvedChatConversation } from "@/lib/chat/chat-types"
import { useAllTypingByChannel, useChannelRealtimeRoom, useChannelTyping } from "@/lib/realtime"

function collectParticipantIds(
  channels: NormalizedChatChannel[],
  detail: NormalizedChatChannel | null | undefined
): string[] {
  const ids = new Set<string>()
  for (const ch of channels) {
    for (const m of ch.members) {
      ids.add(m.userId)
    }
  }
  for (const m of detail?.members ?? []) {
    ids.add(m.userId)
  }
  return [...ids]
}

function useChatDialogsState() {
  const [createOpen, setCreateOpen] = React.useState(false)
  const [dmOpen, setDmOpen] = React.useState(false)
  const [discoverOpen, setDiscoverOpen] = React.useState(false)
  const [searchOpen, setSearchOpen] = React.useState(false)
  const [pinnedOpen, setPinnedOpen] = React.useState(false)
  const [detailsOpen, setDetailsOpen] = React.useState(false)

  return {
    createOpen,
    setCreateOpen,
    dmOpen,
    setDmOpen,
    discoverOpen,
    setDiscoverOpen,
    searchOpen,
    setSearchOpen,
    pinnedOpen,
    setPinnedOpen,
    detailsOpen,
    setDetailsOpen,
  }
}

function useAutoMarkChannelRead(
  activeConversation: ResolvedChatConversation | undefined,
  latestMessageId: string | undefined
) {
  const { mutate: markRead } = useMarkChatChannelReadMutation()
  const lastMarkedRef = React.useRef<string | null>(null)
  const activeChannelId = activeConversation?.id

  React.useEffect(() => {
    if (!activeChannelId || !latestMessageId) {
      return
    }
    const hasUnread = (activeConversation?.unreadCount ?? 0) > 0
    const isDifferentCursor = activeConversation?.raw.lastReadMessageId !== latestMessageId
    const key = `${activeChannelId}:${latestMessageId}`
    if ((hasUnread || isDifferentCursor) && lastMarkedRef.current !== key) {
      lastMarkedRef.current = key
      markRead(
        {
          path: { id: activeChannelId },
          body: { messageId: latestMessageId },
        },
        {
          onError: () => {
            if (lastMarkedRef.current === key) {
              lastMarkedRef.current = null
            }
          },
        }
      )
    }
  }, [
    activeChannelId,
    activeConversation?.raw.lastReadMessageId,
    activeConversation?.unreadCount,
    latestMessageId,
    markRead,
  ])
}

function useResolvedChatConversations(conversationId: string | undefined) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const channelsQuery = useMyChannelsQuery()
  const detailQuery = useChannelDetailQuery(conversationId)
  const rawChannels = React.useMemo(() => channelsQuery.data ?? [], [channelsQuery.data])
  const extraUserIds = React.useMemo(
    () => collectParticipantIds(rawChannels, detailQuery.data),
    [detailQuery.data, rawChannels]
  )
  const directory = useTenantUsersDirectory(extraUserIds)

  const conversations = React.useMemo(
    () =>
      rawChannels.map((channel) =>
        resolveChannelConversation({
          channel: detailQuery.data?.id === channel.id ? detailQuery.data : channel,
          currentUserId: directory.currentUserId,
          getUser: directory.getUserSummary,
          language,
        })
      ),
    [detailQuery.data, directory, rawChannels, language]
  )

  const activeConversation = React.useMemo(() => {
    const inList = conversations.find((c) => c.id === conversationId)
    if (inList) {
      return inList
    }
    return detailQuery.data && detailQuery.data.id === conversationId
      ? resolveChannelConversation({
          channel: detailQuery.data,
          currentUserId: directory.currentUserId,
          getUser: directory.getUserSummary,
          language,
        })
      : undefined
  }, [conversationId, conversations, detailQuery.data, directory, language])

  return {
    isLoadingChannels: channelsQuery.isLoading,
    isChannelsError: channelsQuery.isError,
    refetchChannels: channelsQuery.refetch,
    isLoadingDetail: Boolean(conversationId) && detailQuery.isLoading,
    isDetailError: Boolean(conversationId) && detailQuery.isError,
    refetchDetail: detailQuery.refetch,
    directory,
    conversations,
    activeConversation,
  }
}

export function useChatWorkspace(options: {
  conversationId?: string
  highlightedMessageId?: string
}) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const { conversationId, highlightedMessageId } = options
  const navigate = useNavigate()
  const router = useRouter()
  const dialogs = useChatDialogsState()
  const { effectiveConversationId, isSwitchingConversation, startSwitch, clearSwitch } =
    usePendingConversationSwitch(conversationId)
  const resolved = useResolvedChatConversations(effectiveConversationId)
  const [urlJumpNonce, setUrlJumpNonce] = React.useState(0)

  const activeChannelId = resolved.activeConversation?.id ?? effectiveConversationId
  useChannelRealtimeRoom(activeChannelId)

  const thread = useChannelMessagesThread(activeChannelId, highlightedMessageId)
  const typing = useChannelTyping(activeChannelId)
  const allTypingMap = useAllTypingByChannel()
  const actions = useActiveChannelActions(activeChannelId)

  const typingChannelIds = React.useMemo(
    () =>
      new Set(
        Object.entries(allTypingMap)
          .filter(([, ids]) => ids.length > 0)
          .map(([id]) => id)
      ),
    [allTypingMap]
  )
  const typingLabel = React.useMemo(
    () =>
      formatTypingUsersLabel(
        typing.typingUserIds,
        (uid) => resolved.directory.getUserSummary(uid).name,
        language
      ),
    [resolved.directory, typing.typingUserIds, language]
  )

  useAutoMarkChannelRead(resolved.activeConversation, thread.messages.at(-1)?.id)

  const selectConversation = React.useCallback(
    (nextId: string, targetMessageId?: string) => {
      startSwitch(nextId)
      if (targetMessageId) {
        setUrlJumpNonce((n) => n + 1)
        router.history.push(`/chat/${nextId}?messageId=${targetMessageId}`)
        return
      }
      void navigate({
        to: "/chat/$conversationId",
        params: { conversationId: nextId },
      })
    },
    [navigate, router, startSwitch]
  )

  const handleBackToList = React.useCallback(() => {
    clearSwitch()
    void navigate({ to: "/chat" })
  }, [clearSwitch, navigate])

  const clearUrlMessageId = React.useCallback(() => {
    if (!activeChannelId || !highlightedMessageId) {
      return
    }
    router.history.replace(`/chat/${activeChannelId}`)
  }, [activeChannelId, highlightedMessageId, router])

  return {
    ...resolved,
    effectiveConversationId,
    isSwitchingConversation,
    highlightedMessageId,
    urlJumpNonce,
    clearUrlMessageId,
    thread,
    typing,
    typingChannelIds,
    typingLabel,
    dialogs,
    selectConversation,
    handleBackToList,
    ...actions,
  }
}

export type ChatWorkspaceState = ReturnType<typeof useChatWorkspace>
