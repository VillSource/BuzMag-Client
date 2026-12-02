import { sortMessagesChronologically } from "@/lib/chat/chat-api-parsers"
import type { NormalizedChatMessage } from "@/lib/chat/chat-types"

export interface ScopedOlderState {
  channelId: string | undefined
  items: NormalizedChatMessage[]
  hasOlder: boolean | null
}

export function mergeDeduplicatedMessages(
  lists: readonly NormalizedChatMessage[][]
): NormalizedChatMessage[] {
  const byId = new Map<string, NormalizedChatMessage>()
  for (const list of lists) {
    for (const msg of list) {
      byId.set(msg.id, msg)
    }
  }
  return sortMessagesChronologically([...byId.values()])
}

export function markOlderDeleted(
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

export function patchOlderMessageReactions(
  msg: NormalizedChatMessage,
  payload: {
    messageId: string
    userId: string
    emoji: string
    kind: "added" | "removed"
  }
): NormalizedChatMessage {
  if (msg.id !== payload.messageId) {
    return msg
  }
  if (payload.kind === "removed") {
    return {
      ...msg,
      reactions: msg.reactions.filter(
        (r) => !(r.userId === payload.userId && r.emoji === payload.emoji)
      ),
    }
  }
  if (
    msg.reactions.some(
      (r) => r.userId === payload.userId && r.emoji === payload.emoji
    )
  ) {
    return msg
  }
  return {
    ...msg,
    reactions: [
      ...msg.reactions,
      {
        id: `${payload.messageId}-${payload.userId}-${payload.emoji}`,
        messageId: payload.messageId,
        userId: payload.userId,
        emoji: payload.emoji,
        createdAtUtc: new Date().toISOString(),
      },
    ],
  }
}

export function collectReplyParentIds(
  baseMessages: NormalizedChatMessage[],
  discoveredParents: NormalizedChatMessage[],
  liveReplies: NormalizedChatMessage[]
): string[] {
  const ids = new Set<string>()
  for (const msg of baseMessages) {
    if (!msg.parentMessageId && msg.replyCount > 0) {
      ids.add(msg.id)
    }
  }
  for (const parent of discoveredParents) {
    ids.add(parent.id)
  }
  for (const reply of liveReplies) {
    if (reply.parentMessageId) {
      ids.add(reply.parentMessageId)
    }
  }
  return [...ids]
}

export function filterVisibleReplies(
  replies: NormalizedChatMessage[],
  baseMessages: NormalizedChatMessage[],
  targetMessageId?: string
): NormalizedChatMessage[] {
  const baseIds = new Set(baseMessages.map((m) => m.id))
  const windowStart = baseMessages[0]?.createdAtUtc ?? null

  return replies.filter((reply) => {
    if (reply.parentMessageId && baseIds.has(reply.parentMessageId)) {
      return true
    }
    if (targetMessageId && reply.id === targetMessageId) {
      return true
    }
    return windowStart === null || reply.createdAtUtc >= windowStart
  })
}

export function findOldestTopLevelId(
  messages: NormalizedChatMessage[]
): string | null {
  return (
    messages.find((m) => !m.parentMessageId)?.id ?? messages[0]?.id ?? null
  )
}

export function indexMessagesById(
  messages: NormalizedChatMessage[]
): Map<string, NormalizedChatMessage> {
  const map = new Map<string, NormalizedChatMessage>()
  for (const msg of messages) {
    map.set(msg.id, msg)
  }
  return map
}

export function mergeReplyParentsIndex(
  scannedById: Map<string, NormalizedChatMessage>,
  messagesById: Map<string, NormalizedChatMessage>
): Map<string, NormalizedChatMessage> {
  if (scannedById.size === 0) {
    return messagesById
  }
  const combined = new Map(scannedById)
  for (const [id, msg] of messagesById) {
    combined.set(id, msg)
  }
  return combined
}

export function resolvePromotedHasOlder(
  prev: ScopedOlderState,
  channelId: string,
  promoted: { items: NormalizedChatMessage[]; hasMore: boolean }
): boolean {
  const prevItems = prev.channelId === channelId ? prev.items : []
  const prevOldest = prevItems[0]?.createdAtUtc
  const promotedOldest = promoted.items[0]?.createdAtUtc
  if (!prevOldest || !promotedOldest || promotedOldest <= prevOldest) {
    return promoted.hasMore
  }
  return prev.hasOlder ?? promoted.hasMore
}
