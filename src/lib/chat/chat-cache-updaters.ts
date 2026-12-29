import type { QueryClient } from "@tanstack/react-query"
import { listChannelMessagesQueryKey } from "@/api/generated/hooks/chat/useListChannelMessages"
import { listMessageRepliesQueryKey } from "@/api/generated/hooks/chat/useListMessageReplies"
import { listPinnedMessagesQueryKey } from "@/api/generated/hooks/chat/useListPinnedMessages"
import {
  chatLiveRepliesQueryKey,
  chatOlderReplyDiscoveryQueryKey,
} from "@/hooks/use-chat-older-reply-discovery"
import { CHAT_MESSAGES_PAGE_SIZE } from "@/hooks/use-chat-queries"
import { normalizeChatMessage, parseMessagesList } from "@/lib/chat/chat-api-parsers"
import { bumpChannelPreviewInCache } from "@/lib/chat/chat-channel-cache-updaters"
import { summarizeMessagePreview } from "@/lib/chat/chat-formatters"
import type { NormalizedChatMessage, NormalizedChatReaction } from "@/lib/chat/chat-types"
import type {
  ChatMessageDeletedPayload,
  ChatMessageRealtimeDto,
  ChatReactionChangedPayload,
} from "@/lib/realtime"

export {
  applyChannelMemberReadToCache,
  applyChannelReadToCache,
} from "@/lib/chat/chat-channel-cache-updaters"

const channelMessagesKey = (channelId: string) =>
  listChannelMessagesQueryKey({
    path: { id: channelId },
    query: { pageSize: CHAT_MESSAGES_PAGE_SIZE },
  })
const repliesKey = (parentId: string) =>
  listMessageRepliesQueryKey({ path: { id: parentId }, query: { pageSize: 50 } })

function mapRawMessageList(
  old: unknown,
  transform: (items: NormalizedChatMessage[]) => NormalizedChatMessage[]
): unknown {
  if (old === undefined) {
    return undefined
  }
  const nextItems = transform(parseMessagesList(old))
  if (old && typeof old === "object" && !Array.isArray(old)) {
    const obj = old as Record<string, unknown>
    for (const key of ["items", "messages", "data", "results"]) {
      if (Array.isArray(obj[key])) {
        return { ...obj, [key]: nextItems }
      }
    }
  }
  return nextItems
}

function upsertMessageItem(
  items: NormalizedChatMessage[],
  incoming: NormalizedChatMessage
): NormalizedChatMessage[] {
  if (items.some((m) => m.id === incoming.id)) {
    return items.map((m) => (m.id === incoming.id ? incoming : m))
  }
  return [...items, incoming]
}

export function upsertLiveReplyInCache(
  queryClient: QueryClient,
  reply: NormalizedChatMessage
): void {
  if (!reply.parentMessageId) {
    return
  }
  queryClient.setQueryData<NormalizedChatMessage[]>(
    chatLiveRepliesQueryKey(reply.channelId),
    (old) => upsertMessageItem(old ?? [], reply)
  )
}

export function applyMessageCreatedToCache(options: {
  queryClient: QueryClient
  dto: ChatMessageRealtimeDto
  currentUserId: string
  activeChannelId?: string
}): void {
  const { queryClient, dto, currentUserId, activeChannelId } = options
  const normalized = normalizeChatMessage(dto)
  if (!normalized) {
    return
  }

  const channelKey = channelMessagesKey(normalized.channelId)
  const parentId = normalized.parentMessageId
  const replyKey = parentId ? repliesKey(parentId) : null
  const knownMessages = parseMessagesList(queryClient.getQueryData(replyKey ?? channelKey))
  const liveReplies = replyKey
    ? (queryClient.getQueryData<NormalizedChatMessage[]>(
        chatLiveRepliesQueryKey(normalized.channelId)
      ) ?? [])
    : []
  const isDuplicate = [...knownMessages, ...liveReplies].some(
    (message) => message.id === normalized.id
  )

  if (parentId && replyKey) {
    upsertLiveReplyInCache(queryClient, normalized)
    queryClient.setQueryData(replyKey, (old: unknown) =>
      mapRawMessageList(old, (items) => upsertMessageItem(items, normalized))
    )
    queryClient.setQueryData(channelKey, (old: unknown) =>
      mapRawMessageList(old, (items) =>
        items.map((m) => {
          if (m.id !== parentId || (isDuplicate && normalized.replyCount === 0)) return m
          return { ...m, replyCount: normalized.replyCount || m.replyCount + 1 }
        })
      )
    )
    void queryClient.invalidateQueries({
      queryKey: chatOlderReplyDiscoveryQueryKey(normalized.channelId),
      refetchType: "none",
    })
  } else {
    queryClient.setQueryData(channelKey, (old: unknown) =>
      mapRawMessageList(old, (items) => upsertMessageItem(items, normalized))
    )
  }

  bumpChannelPreviewInCache({
    queryClient,
    message: normalized,
    preview: summarizeMessagePreview(normalized),
    incrementUnread:
      !isDuplicate &&
      normalized.authorUserId !== currentUserId &&
      normalized.channelId !== activeChannelId,
  })
}

export function applyMessageUpdatedToCache(
  queryClient: QueryClient,
  dto: ChatMessageRealtimeDto
): void {
  const normalized = normalizeChatMessage(dto)
  if (!normalized) {
    return
  }
  const replace = (items: NormalizedChatMessage[]) =>
    items.map((m) => (m.id === normalized.id ? normalized : m))

  queryClient.setQueryData(channelMessagesKey(normalized.channelId), (old) =>
    mapRawMessageList(old, replace)
  )
  if (normalized.parentMessageId) {
    queryClient.setQueryData(repliesKey(normalized.parentMessageId), (old) =>
      mapRawMessageList(old, replace)
    )
    queryClient.setQueryData<NormalizedChatMessage[]>(
      chatLiveRepliesQueryKey(normalized.channelId),
      (old) => (old ? replace(old) : old)
    )
  }
  void queryClient.invalidateQueries({
    queryKey: listPinnedMessagesQueryKey({ path: { id: normalized.channelId } }),
  })
}

function toSoftDeletedMessage(
  msg: NormalizedChatMessage,
  targetId: string,
  deletedAt: string
): NormalizedChatMessage {
  if (msg.id !== targetId) {
    return msg
  }
  return {
    ...msg,
    body: null,
    deletedAtUtc: deletedAt,
    attachments: [],
    isPinned: false,
  }
}

export function applyMessageDeletedToCache(
  queryClient: QueryClient,
  payload: ChatMessageDeletedPayload
): void {
  const deletedAt = new Date().toISOString()
  const markDeleted = (items: NormalizedChatMessage[]) =>
    items.map((m) => toSoftDeletedMessage(m, payload.messageId, deletedAt))

  queryClient.setQueryData(channelMessagesKey(payload.channelId), (old) =>
    mapRawMessageList(old, markDeleted)
  )
  queryClient.setQueryData<NormalizedChatMessage[]>(
    chatLiveRepliesQueryKey(payload.channelId),
    (old) => (old ? markDeleted(old) : old)
  )
  queryClient.setQueriesData(
    { queryKey: [{ url: "/api/v1/chat/messages/:id/replies" }] },
    (old: unknown) => mapRawMessageList(old, markDeleted)
  )
  void queryClient.invalidateQueries({
    queryKey: listPinnedMessagesQueryKey({ path: { id: payload.channelId } }),
  })
}

function updateReactionsArray(
  existing: NormalizedChatReaction[],
  payload: ChatReactionChangedPayload
): NormalizedChatReaction[] {
  if (payload.kind === "removed") {
    return existing.filter((r) => !(r.userId === payload.userId && r.emoji === payload.emoji))
  }
  if (existing.some((r) => r.userId === payload.userId && r.emoji === payload.emoji)) {
    return existing
  }
  return [
    ...existing,
    {
      id: `${payload.messageId}-${payload.userId}-${payload.emoji}`,
      messageId: payload.messageId,
      userId: payload.userId,
      emoji: payload.emoji,
      createdAtUtc: new Date().toISOString(),
    },
  ]
}

function patchMessageReactions(
  msg: NormalizedChatMessage,
  payload: ChatReactionChangedPayload
): NormalizedChatMessage {
  if (msg.id !== payload.messageId) {
    return msg
  }
  return { ...msg, reactions: updateReactionsArray(msg.reactions, payload) }
}

export function applyReactionChangedToCache(
  queryClient: QueryClient,
  payload: ChatReactionChangedPayload
): void {
  const patchList = (items: NormalizedChatMessage[]) =>
    items.map((m) => patchMessageReactions(m, payload))

  queryClient.setQueryData(channelMessagesKey(payload.channelId), (old) =>
    mapRawMessageList(old, patchList)
  )
  queryClient.setQueryData<NormalizedChatMessage[]>(
    chatLiveRepliesQueryKey(payload.channelId),
    (old) => (old ? patchList(old) : old)
  )
  queryClient.setQueriesData(
    { queryKey: [{ url: "/api/v1/chat/messages/:id/replies" }] },
    (old: unknown) => mapRawMessageList(old, patchList)
  )
}
