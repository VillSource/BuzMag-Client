import * as React from "react"
import { useNavigate, useRouter } from "@tanstack/react-router"
import type { SendMessageAttachmentInput } from "@/api/generated/types/SendMessageAttachmentInput"
import {
  useDeleteChatMessageMutation,
  useEditChatMessageMutation,
  useMarkChatChannelReadMutation,
  useRestoreChatChannelMutation,
  useSendChatMessageMutation,
  useTogglePinMessageMutation,
  useToggleReactionMutation,
} from "@/hooks/use-chat-mutations"
import {
  useChannelDetailQuery,
  useChannelMessagesThread,
  useMyChannelsQuery,
} from "@/hooks/use-chat-queries"
import { useTenantUsersDirectory } from "@/hooks/use-chat-users"
import {
  formatTypingUsersLabel,
  resolveChannelConversation,
} from "@/lib/chat/chat-formatters"
import type {
  NormalizedChatChannel,
  NormalizedChatMessage,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"
import {
  useAllTypingByChannel,
  useChannelRealtimeRoom,
  useChannelTyping,
} from "@/lib/realtime"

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
    const isDifferentCursor =
      activeConversation?.raw.lastReadMessageId !== latestMessageId
    const key = `${activeChannelId}:${latestMessageId}`
    if ((hasUnread || isDifferentCursor) && lastMarkedRef.current !== key) {
      lastMarkedRef.current = key
      markRead({
        path: { id: activeChannelId },
        body: { messageId: latestMessageId },
      })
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
  const channelsQuery = useMyChannelsQuery()
  const detailQuery = useChannelDetailQuery(conversationId)
  const rawChannels = React.useMemo(
    () => channelsQuery.data ?? [],
    [channelsQuery.data]
  )
  const extraUserIds = React.useMemo(
    () => collectParticipantIds(rawChannels, detailQuery.data),
    [detailQuery.data, rawChannels]
  )
  const directory = useTenantUsersDirectory(extraUserIds)

  const conversations = React.useMemo(
    () =>
      rawChannels.map((channel) =>
        resolveChannelConversation({
          channel:
            detailQuery.data?.id === channel.id ? detailQuery.data : channel,
          currentUserId: directory.currentUserId,
          getUser: directory.getUserSummary,
        })
      ),
    [detailQuery.data, directory, rawChannels]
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
        })
      : undefined
  }, [conversationId, conversations, detailQuery.data, directory])

  return {
    isLoadingChannels: channelsQuery.isLoading,
    directory,
    conversations,
    activeConversation,
  }
}

function useActiveChannelActions(activeChannelId: string | undefined) {
  const sendMutation = useSendChatMessageMutation()
  const editMutation = useEditChatMessageMutation(activeChannelId)
  const deleteMutation = useDeleteChatMessageMutation(activeChannelId)
  const restoreMutation = useRestoreChatChannelMutation()
  const { pinMut, unpinMut } = useTogglePinMessageMutation(activeChannelId)
  const { toggleReaction } = useToggleReactionMutation(activeChannelId)

  return {
    isSending: sendMutation.isPending,
    sendChannelMessage: (payload: {
      body: string | null
      parentMessageId: string | null
      attachments: SendMessageAttachmentInput[] | null
    }) => {
      if (!activeChannelId) {
        return
      }
      sendMutation.mutate({
        path: { id: activeChannelId },
        body: {
          body: payload.body,
          parentMessageId: payload.parentMessageId,
          attachments: payload.attachments,
        },
      })
    },
    toggleReaction,
    editMessage: (id: string, body: string) =>
      editMutation.mutate({ path: { id }, body: { body } }),
    deleteMessage: (id: string) => deleteMutation.mutate({ path: { id } }),
    togglePin: (msg: NormalizedChatMessage) =>
      msg.isPinned
        ? unpinMut.mutate({ path: { id: msg.id } })
        : pinMut.mutate({ path: { id: msg.id } }),
    restoreChannel: () => {
      if (activeChannelId) {
        restoreMutation.mutate({ path: { id: activeChannelId } })
      }
    },
  }
}

export function useChatWorkspace(options: {
  conversationId?: string
  highlightedMessageId?: string
}) {
  const { conversationId, highlightedMessageId } = options
  const navigate = useNavigate()
  const router = useRouter()
  const dialogs = useChatDialogsState()
  const resolved = useResolvedChatConversations(conversationId)

  const activeChannelId = resolved.activeConversation?.id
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
        (uid) => resolved.directory.getUserSummary(uid).name
      ),
    [resolved.directory, typing.typingUserIds]
  )

  useAutoMarkChannelRead(
    resolved.activeConversation,
    thread.messages[thread.messages.length - 1]?.id
  )

  const selectConversation = React.useCallback(
    (nextId: string, targetMessageId?: string) => {
      if (targetMessageId) {
        router.history.push(`/chat/${nextId}?messageId=${targetMessageId}`)
        return
      }
      void navigate({
        to: "/chat/$conversationId",
        params: { conversationId: nextId },
      })
    },
    [navigate, router]
  )

  return {
    ...resolved,
    highlightedMessageId,
    thread,
    typing,
    typingChannelIds,
    typingLabel,
    dialogs,
    selectConversation,
    handleBackToList: () => void navigate({ to: "/chat" }),
    ...actions,
  }
}

export type ChatWorkspaceState = ReturnType<typeof useChatWorkspace>
