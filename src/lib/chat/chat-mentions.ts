import type { ChatUserSummary, NormalizedChannelMember } from "@/lib/chat/chat-types"

export interface ActiveMentionQuery {
  startIndex: number
  endIndex: number
  query: string
}

const ACTIVE_MENTION_PATTERN = /(?:^|\s)@([\w.-]*)$/

export function resolveMentionHandle(user: ChatUserSummary): string {
  const userName = user.userName?.split("@")[0]?.trim()
  const emailName = user.email?.split("@")[0]?.trim()
  return userName || emailName || user.name.trim().toLowerCase().replace(/\s+/g, ".")
}

function mergeMemberWithSummary(
  member: NormalizedChannelMember,
  summary: ChatUserSummary
): ChatUserSummary {
  return {
    id: summary.id,
    name: summary.name,
    userName: summary.userName,
    email: summary.email ?? member.email,
    initials: summary.initials,
    avatarUrl: summary.avatarUrl ?? member.avatarUrl,
    online: summary.online,
  }
}

export function resolveChannelMentionableUsers(options: {
  members: NormalizedChannelMember[]
  currentUserId: string
  getUserSummary: (userId: string, fallbackName?: string | null) => ChatUserSummary
}): ChatUserSummary[] {
  const { members, currentUserId, getUserSummary } = options
  const seen = new Set<string>()
  const result: ChatUserSummary[] = []

  for (const member of members) {
    const userId = member.userId.trim()
    if (!userId || userId === currentUserId || seen.has(userId)) {
      continue
    }
    seen.add(userId)
    const summary = getUserSummary(userId, member.displayName)
    result.push(mergeMemberWithSummary(member, summary))
  }

  return result.toSorted((a, b) => a.name.localeCompare(b.name))
}

export function detectActiveMentionQuery(
  text: string,
  caretIndex: number
): ActiveMentionQuery | null {
  const safeCaret = Math.max(0, Math.min(caretIndex, text.length))
  const beforeCaret = text.slice(0, safeCaret)
  const match = ACTIVE_MENTION_PATTERN.exec(beforeCaret)
  if (!match) {
    return null
  }
  const query = match[1] ?? ""
  const startIndex = safeCaret - query.length - 1
  return {
    startIndex,
    endIndex: safeCaret,
    query,
  }
}

function matchesMentionQuery(user: ChatUserSummary, needle: string): boolean {
  const handle = resolveMentionHandle(user).toLowerCase()
  return (
    user.name.toLowerCase().includes(needle) ||
    handle.includes(needle) ||
    (user.userName?.toLowerCase().includes(needle) ?? false) ||
    (user.email?.toLowerCase().includes(needle) ?? false)
  )
}

export function filterMentionableUsers(users: ChatUserSummary[], query: string): ChatUserSummary[] {
  const needle = query.trim().toLowerCase()
  if (!needle) {
    return users
  }
  return users.filter((u) => matchesMentionQuery(u, needle))
}

export function applyMentionReplacement(options: {
  text: string
  startIndex: number
  endIndex: number
  user: ChatUserSummary
}): { nextText: string; nextCaret: number } {
  const { text, startIndex, endIndex, user } = options
  const handle = resolveMentionHandle(user)
  const safeStart = Math.max(0, startIndex)
  const prefix = text.slice(0, safeStart)
  const suffix = text.slice(Math.max(safeStart, endIndex))
  const trailingSpace = suffix.startsWith(" ") ? "" : " "
  const inserted = `@${handle}${trailingSpace}`
  return {
    nextText: `${prefix}${inserted}${suffix}`,
    nextCaret: prefix.length + inserted.length,
  }
}

export function insertMentionAtCaret(
  text: string,
  caretIndex: number,
  user: ChatUserSummary
): { nextText: string; nextCaret: number } {
  const active = detectActiveMentionQuery(text, caretIndex)
  if (active) {
    return applyMentionReplacement({
      text,
      startIndex: active.startIndex,
      endIndex: active.endIndex,
      user,
    })
  }
  const safeCaret = Math.max(0, Math.min(caretIndex, text.length))
  const prefix = text.slice(0, safeCaret)
  const suffix = text.slice(safeCaret)
  const leadingSpace = prefix.length > 0 && !/\s$/.test(prefix) ? " " : ""
  const trailingSpace = suffix.startsWith(" ") ? "" : " "
  const inserted = `${leadingSpace}@${resolveMentionHandle(user)}${trailingSpace}`
  return {
    nextText: `${prefix}${inserted}${suffix}`,
    nextCaret: prefix.length + inserted.length,
  }
}
