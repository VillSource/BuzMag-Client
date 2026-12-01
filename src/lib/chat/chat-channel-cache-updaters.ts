import type { QueryClient } from "@tanstack/react-query"
import { getChannelByIdQueryKey } from "@/api/generated/hooks/chat/useGetChannelById"
import { listMyChannelsQueryKey } from "@/api/generated/hooks/chat/useListMyChannels"
import { CHAT_CHANNELS_PAGE_QUERY } from "@/hooks/use-chat-queries"
import {
  normalizeChatChannel,
  parseChannelsList,
} from "@/lib/chat/chat-api-parsers"
import type {
  NormalizedChannelMember,
  NormalizedChatChannel,
  NormalizedChatMessage,
} from "@/lib/chat/chat-types"
import type {
  ChatChannelMemberReadPayload,
  ChatChannelReadPayload,
} from "@/lib/realtime"

const myChannelsKey = () =>
  listMyChannelsQueryKey({ query: CHAT_CHANNELS_PAGE_QUERY })

function updateChannelActivityOnMessage(
  ch: NormalizedChatChannel,
  msg: NormalizedChatMessage,
  preview: string,
  incrementUnread: boolean
): NormalizedChatChannel {
  if (ch.id !== msg.channelId) {
    return ch
  }
  return {
    ...ch,
    lastMessagePreview: preview,
    lastActivityAtUtc: msg.createdAtUtc,
    unreadCount: incrementUnread ? ch.unreadCount + 1 : ch.unreadCount,
  }
}

export function bumpChannelPreviewInCache(options: {
  queryClient: QueryClient
  message: NormalizedChatMessage
  preview: string
  incrementUnread: boolean
}): void {
  const { queryClient, message, preview, incrementUnread } = options
  queryClient.setQueryData(myChannelsKey(), (old: unknown) => {
    if (old === undefined) {
      return undefined
    }
    return parseChannelsList(old)
      .map((ch) =>
        updateChannelActivityOnMessage(ch, message, preview, incrementUnread)
      )
      .toSorted((a, b) =>
        (b.lastActivityAtUtc ?? "").localeCompare(a.lastActivityAtUtc ?? "")
      )
  })
}

function patchChannelReadCursor(
  ch: NormalizedChatChannel,
  payload: ChatChannelReadPayload
): NormalizedChatChannel {
  if (ch.id !== payload.channelId) {
    return ch
  }
  return {
    ...ch,
    unreadCount: 0,
    lastReadMessageId: payload.lastReadMessageId,
  }
}

export function applyChannelReadToCache(
  queryClient: QueryClient,
  payload: ChatChannelReadPayload
): void {
  queryClient.setQueryData(myChannelsKey(), (old: unknown) =>
    old === undefined
      ? undefined
      : parseChannelsList(old).map((ch) => patchChannelReadCursor(ch, payload))
  )
}

function patchMemberReadCursor(
  member: NormalizedChannelMember,
  payload: ChatChannelMemberReadPayload
): NormalizedChannelMember {
  if (member.userId !== payload.userId) {
    return member
  }
  return { ...member, lastReadMessageId: payload.lastReadMessageId }
}

export function applyChannelMemberReadToCache(
  queryClient: QueryClient,
  payload: ChatChannelMemberReadPayload
): void {
  const detailKey = getChannelByIdQueryKey({ path: { id: payload.channelId } })
  queryClient.setQueryData(detailKey, (old: unknown) => {
    const channel = normalizeChatChannel(old)
    if (!channel) {
      return old
    }
    return {
      ...channel,
      members: channel.members.map((m) => patchMemberReadCursor(m, payload)),
    }
  })
}
