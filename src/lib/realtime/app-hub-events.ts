export interface ChatMessageAttachmentDto {
  id: string
  fileAssetId: string | null
  url: string
  contentType: string
  originalFileName: string
  sizeBytes: number
}

export interface ChatMessageReactionDto {
  id: string
  messageId: string
  userId: string
  emoji: string
  createdAtUtc: string
}

export interface ChatMessageRealtimeDto {
  id: string
  channelId: string
  authorUserId: string
  body: string | null
  parentMessageId: string | null
  replyCount: number
  editedAtUtc: string | null
  deletedAtUtc: string | null
  createdAtUtc: string
  attachments: ChatMessageAttachmentDto[]
  reactions: ChatMessageReactionDto[]
  isPinned: boolean
  pinnedByUserId: string | null
  pinnedAtUtc: string | null
}

export type MessageAttachmentDto = ChatMessageAttachmentDto
export type MessageReactionDto = ChatMessageReactionDto
export type RealtimeMessageDto = ChatMessageRealtimeDto

export interface PresenceChangedPayload {
  userId: string
  online: boolean
}

export interface ChatTypingStartedPayload {
  channelId: string
  userId: string
}

export interface ChatChannelRefPayload {
  channelId: string
}

export interface ChatChannelMemberPayload {
  channelId: string
  userId: string
}

export interface ChatChannelReadPayload {
  channelId: string
  lastReadMessageId: string
}

export interface ChatChannelMemberReadPayload {
  channelId: string
  userId: string
  lastReadMessageId: string
}

export interface ChatMessageDeletedPayload {
  channelId: string
  messageId: string
}

export interface ChatReactionChangedPayload {
  channelId: string
  messageId: string
  userId: string
  emoji: string
  kind: "added" | "removed"
}

export interface NotificationCreatedPayload {
  id: string
  type: string
  title: string
  body: string | null
  link: string | null
  source: string
  createdAtUtc: string
}

/** Map of all Server -> Client SignalR event names to their payload types. */
export interface AppHubServerEvents {
  PresenceChanged: PresenceChangedPayload
  ChatTypingStarted: ChatTypingStartedPayload
  ChatChannelAdded: ChatChannelRefPayload
  ChatChannelRemoved: ChatChannelRefPayload
  ChatChannelMemberAdded: ChatChannelMemberPayload
  ChatChannelMemberRemoved: ChatChannelMemberPayload
  ChatChannelRead: ChatChannelReadPayload
  ChatChannelMemberRead: ChatChannelMemberReadPayload
  ChatMessageCreated: ChatMessageRealtimeDto
  ChatMessageEdited: ChatMessageRealtimeDto
  ChatMessageDeleted: ChatMessageDeletedPayload
  ChatMessagePinned: ChatMessageRealtimeDto
  ChatMessageUnpinned: ChatMessageRealtimeDto
  ChatReactionChanged: ChatReactionChangedPayload
  NotificationCreated: NotificationCreatedPayload
}

export type AppHubEventName = keyof AppHubServerEvents

/** Map of all Client -> Server SignalR hub method names to their argument tuples. */
export interface AppHubClientMethods {
  JoinChannel: [channelId: string]
  Typing: [channelId: string]
}

export type AppHubMethodName = keyof AppHubClientMethods

export const APP_HUB_EVENTS: { readonly [K in AppHubEventName]: K } = {
  PresenceChanged: "PresenceChanged",
  ChatTypingStarted: "ChatTypingStarted",
  ChatChannelAdded: "ChatChannelAdded",
  ChatChannelRemoved: "ChatChannelRemoved",
  ChatChannelMemberAdded: "ChatChannelMemberAdded",
  ChatChannelMemberRemoved: "ChatChannelMemberRemoved",
  ChatChannelRead: "ChatChannelRead",
  ChatChannelMemberRead: "ChatChannelMemberRead",
  ChatMessageCreated: "ChatMessageCreated",
  ChatMessageEdited: "ChatMessageEdited",
  ChatMessageDeleted: "ChatMessageDeleted",
  ChatMessagePinned: "ChatMessagePinned",
  ChatMessageUnpinned: "ChatMessageUnpinned",
  ChatReactionChanged: "ChatReactionChanged",
  NotificationCreated: "NotificationCreated",
}

export const APP_HUB_METHODS: { readonly [K in AppHubMethodName]: K } = {
  JoinChannel: "JoinChannel",
  Typing: "Typing",
}

export type AppHubEventHandlerMap = Partial<{
  [K in AppHubEventName]: (payload: AppHubServerEvents[K]) => void
}>
