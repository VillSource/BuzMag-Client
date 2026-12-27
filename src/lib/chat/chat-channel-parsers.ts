import {
  extractItemsArray,
  isJsonRecord,
  pickTrimmedString,
  toFiniteNumber,
} from "@/lib/chat/chat-message-parsers"
import type {
  ChatChannelKind,
  NormalizedChannelMember,
  NormalizedChatChannel,
} from "@/lib/chat/chat-types"

function isMemberAdmin(raw: Record<string, unknown>): boolean {
  if (raw.isAdmin === true) {
    return true
  }
  const role =
    typeof raw.role === "string" || typeof raw.role === "number"
      ? String(raw.role).toLowerCase()
      : ""
  return role === "admin" || role === "owner"
}

function normalizeChannelMember(raw: unknown): NormalizedChannelMember | null {
  if (typeof raw === "string" && raw.trim().length > 0) {
    return {
      userId: raw.trim(),
      role: "member",
      lastReadMessageId: null,
      joinedAtUtc: null,
      displayName: null,
      email: null,
      avatarUrl: null,
    }
  }
  if (!isJsonRecord(raw)) {
    return null
  }
  const userId = pickTrimmedString(raw, ["userId", "id"])
  if (!userId) {
    return null
  }
  return {
    userId,
    role: isMemberAdmin(raw) ? "admin" : "member",
    lastReadMessageId: pickTrimmedString(raw, ["lastReadMessageId"]),
    joinedAtUtc: pickTrimmedString(raw, ["joinedAtUtc"]),
    displayName: pickTrimmedString(raw, [
      "displayName",
      "fullName",
      "userName",
      "name",
    ]),
    email: pickTrimmedString(raw, ["email"]),
    avatarUrl: pickTrimmedString(raw, ["avatarUrl", "imageUrl"]),
  }
}

function inferChannelKind(raw: Record<string, unknown>): ChatChannelKind {
  if (raw.isDirect === true || raw.isDm === true) {
    return "direct"
  }
  const rawType = raw.type ?? raw.kind ?? raw.channelType
  const typeText =
    typeof rawType === "string" || typeof rawType === "number"
      ? String(rawType).toLowerCase()
      : ""
  return typeText.includes("direct") || typeText.includes("dm")
    ? "direct"
    : "channel"
}

function inferIsPrivate(
  raw: Record<string, unknown>,
  kind: ChatChannelKind
): boolean {
  if (typeof raw.isPrivate === "boolean") {
    return raw.isPrivate
  }
  const rawVisibility = raw.type ?? raw.visibility
  const visibilityText =
    typeof rawVisibility === "string" || typeof rawVisibility === "number"
      ? String(rawVisibility).toLowerCase()
      : ""
  return kind === "direct" || visibilityText.includes("private")
}

function extractLastMessagePreview(raw: Record<string, unknown>): string {
  const direct = pickTrimmedString(raw, [
    "lastMessagePreview",
    "lastMessageBody",
  ])
  if (direct) {
    return direct
  }
  if (!isJsonRecord(raw.lastMessage)) {
    return ""
  }
  const msgBody = pickTrimmedString(raw.lastMessage, ["body"])
  if (msgBody) {
    return msgBody
  }
  return Array.isArray(raw.lastMessage.attachments) &&
    raw.lastMessage.attachments.length > 0
    ? "Shared an attachment"
    : ""
}

function extractLastActivityAt(raw: Record<string, unknown>): string | null {
  const direct = pickTrimmedString(raw, [
    "lastActivityAtUtc",
    "lastMessageAtUtc",
    "updatedAtUtc",
  ])
  if (direct) {
    return direct
  }
  if (isJsonRecord(raw.lastMessage)) {
    const msgTime = pickTrimmedString(raw.lastMessage, ["createdAtUtc"])
    if (msgTime) {
      return msgTime
    }
  }
  return pickTrimmedString(raw, ["createdAtUtc"])
}

function parseChannelMembers(raw: Record<string, unknown>): NormalizedChannelMember[] {
  const candidate = raw.members ?? raw.participants ?? raw.memberUserIds
  if (!Array.isArray(candidate)) {
    return []
  }
  return candidate
    .map(normalizeChannelMember)
    .filter((m): m is NormalizedChannelMember => m !== null)
}

export function normalizeChatChannel(
  raw: unknown
): NormalizedChatChannel | null {
  const unwrapped = isJsonRecord(raw) && isJsonRecord(raw.data) ? raw.data : raw
  if (!isJsonRecord(unwrapped)) {
    return null
  }
  const id = pickTrimmedString(unwrapped, ["id", "channelId"])
  if (!id) {
    return null
  }
  const members = parseChannelMembers(unwrapped)
  const kind = inferChannelKind(unwrapped)
  const archivedAtUtc = pickTrimmedString(unwrapped, [
    "archivedAtUtc",
    "deletedAtUtc",
  ])

  return {
    id,
    name: pickTrimmedString(unwrapped, ["name", "title"]),
    description: pickTrimmedString(unwrapped, ["description", "topic"]),
    kind,
    isPrivate: inferIsPrivate(unwrapped, kind),
    isArchived: Boolean(unwrapped.isArchived || archivedAtUtc),
    archivedAtUtc,
    unreadCount: toFiniteNumber(unwrapped.unreadCount, 0),
    lastReadMessageId: pickTrimmedString(unwrapped, ["lastReadMessageId"]),
    lastMessagePreview: extractLastMessagePreview(unwrapped),
    lastActivityAtUtc: extractLastActivityAt(unwrapped),
    createdByUserId: pickTrimmedString(unwrapped, [
      "createdByUserId",
      "ownerUserId",
    ]),
    memberCount: toFiniteNumber(
      unwrapped.memberCount ?? unwrapped.membersCount,
      members.length
    ),
    members,
  }
}

export function parseChannelsList(raw: unknown): NormalizedChatChannel[] {
  return extractItemsArray(raw)
    .map(normalizeChatChannel)
    .filter((c): c is NormalizedChatChannel => c !== null)
}

export function extractChannelId(raw: unknown): string | null {
  if (typeof raw === "string" && raw.trim().length > 0) {
    return raw.trim()
  }
  return normalizeChatChannel(raw)?.id ?? null
}
