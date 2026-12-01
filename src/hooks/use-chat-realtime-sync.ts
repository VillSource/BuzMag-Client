import { useQueryClient } from "@tanstack/react-query"
import { listMyChannelsQueryKey } from "@/api/generated/hooks/chat/useListMyChannels"
import { invalidateChannelsCache } from "@/hooks/use-chat-channel-mutations"
import { CHAT_CHANNELS_PAGE_QUERY } from "@/hooks/use-chat-queries"
import { parseChannelsList } from "@/lib/chat/chat-api-parsers"
import {
  applyChannelMemberReadToCache,
  applyChannelReadToCache,
  applyMessageCreatedToCache,
  applyMessageDeletedToCache,
  applyMessageUpdatedToCache,
  applyReactionChangedToCache,
} from "@/lib/chat/chat-cache-updaters"
import { useAppHubEventHandlers } from "@/lib/realtime"

export function useChatRealtimeSync(options: {
  currentUserId: string
  activeChannelId?: string
  onRemovedFromActiveChannel?: () => void
}): void {
  const { currentUserId, activeChannelId, onRemovedFromActiveChannel } = options
  const queryClient = useQueryClient()

  useAppHubEventHandlers({
    ChatChannelAdded: ({ channelId }) => {
      invalidateChannelsCache(queryClient, channelId)
    },
    ChatChannelRemoved: ({ channelId }) => {
      const listKey = listMyChannelsQueryKey({
        query: CHAT_CHANNELS_PAGE_QUERY,
      })
      queryClient.setQueryData(listKey, (old: unknown) =>
        old === undefined
          ? undefined
          : parseChannelsList(old).filter((ch) => ch.id !== channelId)
      )
      invalidateChannelsCache(queryClient)
      if (channelId && channelId === activeChannelId) {
        onRemovedFromActiveChannel?.()
      }
    },
    ChatChannelMemberAdded: ({ channelId }) => {
      invalidateChannelsCache(queryClient, channelId)
    },
    ChatChannelMemberRemoved: ({ channelId, userId }) => {
      invalidateChannelsCache(queryClient, channelId)
      if (userId === currentUserId && channelId === activeChannelId) {
        onRemovedFromActiveChannel?.()
      }
    },
    ChatChannelRead: (payload) => {
      applyChannelReadToCache(queryClient, payload)
    },
    ChatChannelMemberRead: (payload) => {
      applyChannelMemberReadToCache(queryClient, payload)
    },
    ChatMessageCreated: (dto) => {
      applyMessageCreatedToCache({
        queryClient,
        dto,
        currentUserId,
        activeChannelId,
      })
    },
    ChatMessageEdited: (dto) => {
      applyMessageUpdatedToCache(queryClient, dto)
    },
    ChatMessagePinned: (dto) => {
      applyMessageUpdatedToCache(queryClient, dto)
    },
    ChatMessageUnpinned: (dto) => {
      applyMessageUpdatedToCache(queryClient, dto)
    },
    ChatMessageDeleted: (payload) => {
      applyMessageDeletedToCache(queryClient, payload)
    },
    ChatReactionChanged: (payload) => {
      applyReactionChangedToCache(queryClient, payload)
    },
  })
}
