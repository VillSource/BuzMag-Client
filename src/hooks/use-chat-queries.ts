import { keepPreviousData } from "@tanstack/react-query"
import { useDiscoverChannels } from "@/api/generated/hooks/chat/useDiscoverChannels"
import { useGetChannelById } from "@/api/generated/hooks/chat/useGetChannelById"
import { useListMessageReplies } from "@/api/generated/hooks/chat/useListMessageReplies"
import { useListMyChannels } from "@/api/generated/hooks/chat/useListMyChannels"
import { useListPinnedMessages } from "@/api/generated/hooks/chat/useListPinnedMessages"
import { useSearchMessages } from "@/api/generated/hooks/chat/useSearchMessages"
import {
  normalizeChatChannel,
  parseChannelsList,
  parseMessagesList,
  sortMessagesChronologically,
} from "@/lib/chat/chat-api-parsers"
import type {
  NormalizedChatChannel,
  NormalizedChatMessage,
} from "@/lib/chat/chat-types"

export {
  CHAT_MESSAGES_PAGE_SIZE,
  useChannelMessagesThread,
} from "@/hooks/use-chat-thread-messages"

export const CHAT_CHANNELS_PAGE_QUERY = { page: 1, pageSize: 100 } as const

export function useMyChannelsQuery(enabled = true) {
  return useListMyChannels<NormalizedChatChannel[]>(
    { query: CHAT_CHANNELS_PAGE_QUERY },
    { query: { enabled, select: parseChannelsList } }
  )
}

export function useChannelDetailQuery(channelId: string | undefined) {
  return useGetChannelById<NormalizedChatChannel | null>(
    { path: { id: channelId ?? "" } },
    {
      query: {
        enabled: Boolean(channelId),
        staleTime: 30_000,
        select: normalizeChatChannel,
      },
    }
  )
}

export function useDiscoverChannelsQuery(search: string, enabled: boolean) {
  return useDiscoverChannels<NormalizedChatChannel[]>(
    {
      query: {
        search: search.trim() || undefined,
        page: 1,
        pageSize: 50,
      },
    },
    {
      query: {
        enabled,
        placeholderData: keepPreviousData,
        select: parseChannelsList,
      },
    }
  )
}

export function usePinnedMessagesQuery(
  channelId: string | undefined,
  enabled: boolean
) {
  return useListPinnedMessages<NormalizedChatMessage[]>(
    { path: { id: channelId ?? "" } },
    {
      query: {
        enabled: enabled && Boolean(channelId),
        select: parseMessagesList,
      },
    }
  )
}

export function useMessageRepliesQuery(parentMessageId: string | undefined) {
  return useListMessageReplies<NormalizedChatMessage[]>(
    { path: { id: parentMessageId ?? "" }, query: { pageSize: 50 } },
    {
      query: {
        enabled: Boolean(parentMessageId),
        select: (raw) => sortMessagesChronologically(parseMessagesList(raw)),
      },
    }
  )
}

export function useSearchChatMessagesQuery(options: {
  query: string
  channelId?: string
  enabled: boolean
}) {
  const trimmed = options.query.trim()
  return useSearchMessages<NormalizedChatMessage[]>(
    {
      query: {
        q: trimmed,
        channelId: options.channelId || undefined,
        page: 1,
        pageSize: 30,
      },
    },
    {
      query: {
        enabled: options.enabled && trimmed.length >= 2,
        placeholderData: keepPreviousData,
        select: parseMessagesList,
      },
    }
  )
}
