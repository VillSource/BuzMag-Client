import i18n from "@/lib/i18n"
import type {
  NormalizedChatAttachment,
  NormalizedChatMessage,
  NormalizedChatReaction,
  ParsedMessagesPage,
} from "@/lib/chat/chat-types"

export function isJsonRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

export function pickTrimmedString(
  record: Record<string, unknown>,
  keys: readonly string[]
): string | null {
  for (const key of keys) {
    const val = record[key]
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim()
    }
  }
  return null
}

export function toFiniteNumber(value: unknown, fallback = 0): number {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value
  }
  if (typeof value === "string" && value.trim().length > 0) {
    const num = Number(value)
    if (Number.isFinite(num)) {
      return num
    }
  }
  return fallback
}

export function extractItemsArray(raw: unknown): unknown[] {
  if (Array.isArray(raw)) {
    return raw
  }
  if (!isJsonRecord(raw)) {
    return []
  }
  for (const key of ["items", "messages", "channels", "results", "data"]) {
    if (Array.isArray(raw[key])) {
      return raw[key] as unknown[]
    }
  }
  return []
}

export function normalizeChatAttachment(raw: unknown): NormalizedChatAttachment | null {
  if (!isJsonRecord(raw)) {
    return null
  }
  const id = pickTrimmedString(raw, ["id", "fileAssetId", "url"])
  if (!id) {
    return null
  }
  return {
    id,
    fileAssetId: pickTrimmedString(raw, ["fileAssetId"]),
    url: pickTrimmedString(raw, ["url"]) ?? "",
    contentType: pickTrimmedString(raw, ["contentType"]) ?? "application/octet-stream",
    originalFileName:
      pickTrimmedString(raw, ["originalFileName", "fileName"]) ??
      i18n.t("chatUi.dynamic.fallbackAttachmentName"),
    sizeBytes: Math.max(0, toFiniteNumber(raw.sizeBytes)),
  }
}

export function normalizeChatReaction(raw: unknown): NormalizedChatReaction | null {
  if (!isJsonRecord(raw)) {
    return null
  }
  const emoji = pickTrimmedString(raw, ["emoji"])
  const userId = pickTrimmedString(raw, ["userId"])
  if (!emoji || !userId) {
    return null
  }
  const messageId = pickTrimmedString(raw, ["messageId"]) ?? ""
  return {
    id: pickTrimmedString(raw, ["id"]) ?? `${messageId}-${userId}-${emoji}`,
    messageId,
    userId,
    emoji,
    createdAtUtc: pickTrimmedString(raw, ["createdAtUtc"]) ?? new Date().toISOString(),
  }
}

function parseChildList<T>(rawList: unknown, mapper: (item: unknown) => T | null): T[] {
  if (!Array.isArray(rawList)) {
    return []
  }
  return rawList.map(mapper).filter((item): item is T => item !== null)
}

export function normalizeChatMessage(raw: unknown): NormalizedChatMessage | null {
  if (!isJsonRecord(raw)) {
    return null
  }
  const id = pickTrimmedString(raw, ["id"])
  const channelId = pickTrimmedString(raw, ["channelId"])
  if (!id || !channelId) {
    return null
  }
  return {
    id,
    channelId,
    authorUserId: pickTrimmedString(raw, ["authorUserId"]) ?? "unknown",
    body: typeof raw.body === "string" ? raw.body : null,
    parentMessageId: pickTrimmedString(raw, ["parentMessageId"]),
    replyCount: Math.max(0, toFiniteNumber(raw.replyCount)),
    editedAtUtc: pickTrimmedString(raw, ["editedAtUtc"]),
    deletedAtUtc: pickTrimmedString(raw, ["deletedAtUtc"]),
    createdAtUtc: pickTrimmedString(raw, ["createdAtUtc"]) ?? new Date().toISOString(),
    attachments: parseChildList(raw.attachments, normalizeChatAttachment),
    reactions: parseChildList(raw.reactions, normalizeChatReaction),
    isPinned: Boolean(raw.isPinned),
    pinnedByUserId: pickTrimmedString(raw, ["pinnedByUserId"]),
    pinnedAtUtc: pickTrimmedString(raw, ["pinnedAtUtc"]),
  }
}

export function sortMessagesChronologically(
  messages: NormalizedChatMessage[]
): NormalizedChatMessage[] {
  return messages.toSorted(
    (a, b) => (Date.parse(a.createdAtUtc) || 0) - (Date.parse(b.createdAtUtc) || 0)
  )
}

export function parseMessagesPage(raw: unknown, requestedPageSize: number): ParsedMessagesPage {
  const items = sortMessagesChronologically(
    extractItemsArray(raw)
      .map(normalizeChatMessage)
      .filter((m): m is NormalizedChatMessage => m !== null)
  )
  const oldestMessageId = items[0]?.id ?? null

  if (isJsonRecord(raw)) {
    const explicitMore = raw.hasMore ?? raw.hasNext
    if (typeof explicitMore === "boolean") {
      return { items, oldestMessageId, hasMore: explicitMore }
    }
    if (pickTrimmedString(raw, ["nextCursor", "nextBefore"])) {
      return { items, oldestMessageId, hasMore: true }
    }
  }
  return {
    items,
    oldestMessageId,
    hasMore: requestedPageSize > 0 && items.length >= requestedPageSize,
  }
}

export function parseMessagesList(raw: unknown): NormalizedChatMessage[] {
  return extractItemsArray(raw)
    .map(normalizeChatMessage)
    .filter((m): m is NormalizedChatMessage => m !== null)
}
