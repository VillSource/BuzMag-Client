import type { SendMessageAttachmentInput } from "@/api/generated/types/SendMessageAttachmentInput"
import type { NormalizedFileAsset } from "@/lib/files/file-api-parsers"

export type ChatChannelKind = "channel" | "direct"

export interface NormalizedChannelMember {
  userId: string
  role: "admin" | "member"
  lastReadMessageId: string | null
  joinedAtUtc: string | null
  displayName: string | null
  email: string | null
  avatarUrl: string | null
}

export interface NormalizedChatChannel {
  id: string
  name: string | null
  description: string | null
  kind: ChatChannelKind
  isPrivate: boolean
  isArchived: boolean
  archivedAtUtc: string | null
  unreadCount: number
  lastReadMessageId: string | null
  lastMessagePreview: string
  lastActivityAtUtc: string | null
  createdByUserId: string | null
  memberCount: number
  members: NormalizedChannelMember[]
}

export interface NormalizedChatAttachment {
  id: string
  fileAssetId: string | null
  url: string
  contentType: string
  originalFileName: string
  sizeBytes: number
}

export interface NormalizedChatReaction {
  id: string
  messageId: string
  userId: string
  emoji: string
  createdAtUtc: string
}

export interface GroupedChatReaction {
  emoji: string
  count: number
  reactedByMe: boolean
  userIds: string[]
}

export interface NormalizedChatMessage {
  id: string
  channelId: string
  authorUserId: string
  body: string | null
  parentMessageId: string | null
  replyCount: number
  editedAtUtc: string | null
  deletedAtUtc: string | null
  createdAtUtc: string
  attachments: NormalizedChatAttachment[]
  reactions: NormalizedChatReaction[]
  isPinned: boolean
  pinnedByUserId: string | null
  pinnedAtUtc: string | null
}

export interface ParsedMessagesPage {
  items: NormalizedChatMessage[]
  oldestMessageId: string | null
  hasMore: boolean
}

export interface ChatUserSummary {
  id: string
  name: string
  userName: string | null
  email: string | null
  initials: string
  avatarUrl: string | null
  online: boolean
}

export interface ResolvedChatConversation {
  id: string
  raw: NormalizedChatChannel
  title: string
  subtitle: string
  initials: string
  kind: ChatChannelKind
  isPrivate: boolean
  isArchived: boolean
  online: boolean
  unreadCount: number
  lastMessagePreview: string
  lastMessageAt: string
  memberCount: number
  isCurrentUserAdmin: boolean
}

export interface PendingChatAttachment {
  localId: string
  file: File
  status: "uploading" | "done" | "error"
  progress: number
  error?: string
  uploadedInput?: SendMessageAttachmentInput
  asset?: NormalizedFileAsset
}

export const QUICK_REACTION_EMOJIS = [
  "👍",
  "❤️",
  "😂",
  "🎉",
  "🚀",
  "👀",
] as const
