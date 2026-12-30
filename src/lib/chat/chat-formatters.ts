import i18n from "@/lib/i18n"
import { th } from "date-fns/locale"
import { format, isToday, isYesterday } from "date-fns"
import type {
  ChatUserSummary,
  GroupedChatReaction,
  NormalizedChannelMember,
  NormalizedChatChannel,
  NormalizedChatMessage,
  NormalizedChatReaction,
  ResolvedChatConversation,
} from "@/lib/chat/chat-types"

export function computeInitials(label: string): string {
  const parts = label
    .split(/[\s._-]+/)
    .map((p) => p.trim())
    .filter(Boolean)
  if (parts.length === 0) {
    return "U"
  }
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase()
  }
  return `${parts[0][0]}${parts.at(-1)?.[0] ?? ""}`.toUpperCase()
}

function safeParseDate(isoUtc: string | null): Date | null {
  if (!isoUtc) {
    return null
  }
  const parsed = new Date(isoUtc)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function formatMessageTimestamp(isoUtc: string): string {
  const date = safeParseDate(isoUtc)
  if (!date) {
    return ""
  }
  return format(date, "HH:mm")
}

export function formatChannelActivityTime(
  isoUtc: string | null,
  language = i18n.resolvedLanguage ?? "en"
): string {
  const date = safeParseDate(isoUtc)
  if (!date) {
    return ""
  }
  if (isToday(date)) {
    return format(date, "HH:mm")
  }
  if (isYesterday(date)) {
    return i18n.getFixedT(language)("chatExtra.dynamic.yesterday")
  }
  return language === "th" ? format(date, "d MMM", { locale: th }) : format(date, "MMM d")
}

export function formatMessageDateTime(isoUtc: string): string {
  const date = safeParseDate(isoUtc)
  if (!date) {
    return ""
  }
  if (isToday(date)) {
    return format(date, "HH:mm")
  }
  if (isYesterday(date)) {
    return `${i18n.t("chatExtra.dynamic.yesterday")} ${format(date, "HH:mm")}`
  }
  return i18n.resolvedLanguage === "th"
    ? format(date, "d MMM, HH:mm", { locale: th })
    : format(date, "MMM d, HH:mm")
}

export function formatMessageDateGroup(
  isoUtc: string,
  language = i18n.resolvedLanguage ?? "en"
): string {
  const date = safeParseDate(isoUtc)
  if (!date) {
    return i18n.getFixedT(language)("chatExtra.dynamic.recent")
  }
  if (isToday(date)) {
    return i18n.getFixedT(language)("chatExtra.dynamic.today")
  }
  if (isYesterday(date)) {
    return i18n.getFixedT(language)("chatExtra.dynamic.yesterday")
  }
  return language === "th"
    ? format(date, "d MMMM yyyy", { locale: th })
    : format(date, "MMMM d, yyyy")
}

export function groupMessageReactions(
  reactions: NormalizedChatReaction[],
  currentUserId?: string
): GroupedChatReaction[] {
  const map = new Map<string, Set<string>>()
  for (const r of reactions) {
    let set = map.get(r.emoji)
    if (!set) {
      set = new Set()
      map.set(r.emoji, set)
    }
    set.add(r.userId)
  }

  const grouped: GroupedChatReaction[] = []
  for (const [emoji, users] of map) {
    const userIds = [...users]
    grouped.push({
      emoji,
      count: userIds.length,
      reactedByMe: Boolean(currentUserId && users.has(currentUserId)),
      userIds,
    })
  }
  return grouped
}

export function summarizeMessagePreview(msg: NormalizedChatMessage): string {
  if (msg.deletedAtUtc) {
    return i18n.t("chatUi.dynamic.messageDeletedPreview")
  }
  if (msg.body && msg.body.trim().length > 0) {
    return msg.body.trim()
  }
  if (msg.attachments.length > 0) {
    return i18n.t("chatUi.dynamic.attachedPreview", {
      name: msg.attachments[0].originalFileName,
    })
  }
  return i18n.t("chatUi.dynamic.newMessagePreview")
}

function resolveDirectConversationMeta(
  members: NormalizedChannelMember[],
  currentUserId: string,
  getUser: (userId: string, fallbackName?: string | null) => ChatUserSummary
): { title: string; subtitle: string; initials: string; online: boolean } {
  const others = members.filter((m) => m.userId !== currentUserId)
  if (others.length === 0) {
    const self = getUser(currentUserId, i18n.t("chatUi.dynamic.noteToSelf"))
    return {
      title: i18n.t("chatUi.dynamic.selfName", { name: self.name }),
      subtitle: i18n.t("chatUi.dynamic.personalDirectSpace"),
      initials: self.initials,
      online: true,
    }
  }
  if (others.length === 1) {
    const peer = getUser(others[0].userId, others[0].displayName)
    return {
      title: peer.name,
      subtitle: peer.online
        ? i18n.t("chatUi.dynamic.online")
        : peer.email || i18n.t("chatUi.dynamic.directMessage"),
      initials: peer.initials,
      online: peer.online,
    }
  }
  const names = others.map((m) => getUser(m.userId, m.displayName).name)
  const anyOnline = others.some((m) => getUser(m.userId, m.displayName).online)
  return {
    title: names.join(", "),
    subtitle: i18n.t("chatUi.dynamic.groupDmMembers", { count: members.length }),
    initials: computeInitials(names[0] ?? "GD"),
    online: anyOnline,
  }
}

function resolveNamedChannelMeta(channel: NormalizedChatChannel) {
  const title = channel.name || i18n.t("chatUi.dynamic.untitledChannel")
  const visibilityLabel = channel.isPrivate
    ? i18n.t("chatUi.dynamic.privateChannel")
    : i18n.t("chatUi.dynamic.publicChannel")
  return {
    title,
    subtitle: channel.description || visibilityLabel,
    initials: computeInitials(title),
    online: false,
  }
}

export function resolveChannelConversation(options: {
  channel: NormalizedChatChannel
  currentUserId: string
  getUser: (userId: string, fallbackName?: string | null) => ChatUserSummary
  language?: string
}): ResolvedChatConversation {
  const { channel, currentUserId, getUser } = options
  const meMember = channel.members.find((m) => m.userId === currentUserId)
  const isCurrentUserAdmin = meMember?.role === "admin" || channel.createdByUserId === currentUserId

  const meta =
    channel.kind === "direct" && !channel.name
      ? resolveDirectConversationMeta(channel.members, currentUserId, getUser)
      : resolveNamedChannelMeta(channel)

  const memberCount = Math.max(channel.memberCount, channel.members.length)
  const fallbackPreview =
    channel.kind === "direct" ? i18n.t("chatUi.dynamic.startConversation") : meta.subtitle

  return {
    id: channel.id,
    raw: channel,
    title: meta.title,
    subtitle: meta.subtitle,
    initials: meta.initials,
    kind: channel.kind,
    isPrivate: channel.isPrivate,
    isArchived: channel.isArchived,
    online: meta.online,
    unreadCount: channel.unreadCount,
    lastMessagePreview: channel.lastMessagePreview || fallbackPreview,
    lastMessageAt: formatChannelActivityTime(channel.lastActivityAtUtc, options.language),
    memberCount,
    isCurrentUserAdmin,
  }
}

const GROUPING_WINDOW_MS = 5 * 60_000

export function isConsecutiveSameAuthor(
  previous: NormalizedChatMessage | null | undefined,
  current: NormalizedChatMessage
): boolean {
  if (previous?.authorUserId !== current.authorUserId) {
    return false
  }
  if (
    formatMessageDateGroup(previous.createdAtUtc) !== formatMessageDateGroup(current.createdAtUtc)
  ) {
    return false
  }
  const prevDate = safeParseDate(previous.createdAtUtc)
  const currDate = safeParseDate(current.createdAtUtc)
  if (!prevDate || !currDate) {
    return true
  }
  return Math.abs(currDate.getTime() - prevDate.getTime()) <= GROUPING_WINDOW_MS
}

export function formatTypingUsersLabel(
  typingUserIds: readonly string[],
  getUserName: (userId: string) => string,
  language = i18n.resolvedLanguage ?? "en"
): string | null {
  if (typingUserIds.length === 0) {
    return null
  }
  const names = typingUserIds.map(getUserName)
  if (names.length === 1) {
    return i18n.getFixedT(language)("chatExtra.dynamic.typingOne", { name: names[0] })
  }
  if (names.length === 2) {
    return i18n.getFixedT(language)("chatExtra.dynamic.typingTwo", {
      first: names[0],
      second: names[1],
    })
  }
  return i18n.getFixedT(language)("chatExtra.dynamic.typingMany", {
    name: names[0],
    count: names.length - 1,
  })
}
