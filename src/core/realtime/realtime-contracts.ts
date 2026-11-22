/**
 * Global Realtime Hub & Event Contracts
 *
 * One SignalR connection per authenticated session at `/api/v1/realtime/hub`
 * shared across all BuzMag modules (Chat, Presence, Notifications, Workflows).
 */

export const REALTIME_HUB_PATH = '/api/v1/realtime/hub';

export const REALTIME_EVENTS = {
  // Chat typing
  chatTypingStarted: 'ChatTypingStarted',
  chatTypingStopped: 'ChatTypingStopped',

  // Chat messages & threads
  chatMessageCreated: 'ChatMessageCreated',
  chatMessageUpdated: ['ChatMessageUpdated', 'ChatMessageEdited'],
  chatMessageDeleted: 'ChatMessageDeleted',

  // Chat reactions & pins
  chatReactionAdded: ['ChatReactionAdded', 'ChatMessageReactionAdded'],
  chatReactionRemoved: ['ChatReactionRemoved', 'ChatMessageReactionRemoved'],
  chatMessagePinned: 'ChatMessagePinned',
  chatMessageUnpinned: 'ChatMessageUnpinned',

  // Chat channels & membership
  chatChannelCreated: 'ChatChannelCreated',
  chatChannelUpdated: 'ChatChannelUpdated',
  chatChannelArchived: 'ChatChannelArchived',
  chatChannelRestored: 'ChatChannelRestored',
  chatChannelMemberAdded: ['ChatChannelMemberAdded', 'ChatMemberAdded'],
  chatChannelMemberRemoved: ['ChatChannelMemberRemoved', 'ChatMemberRemoved'],

  // Chat read receipts
  chatChannelMemberRead: 'ChatChannelMemberRead',
  chatChannelRead: 'ChatChannelRead',

  // Presence & workspace events
  presenceChanged: ['PresenceChanged', 'RealtimePresenceChanged', 'UserOnline', 'UserOffline'],
} as const;

export const REALTIME_HUB_METHODS = {
  joinChannel: 'JoinChannel',
  leaveChannel: 'LeaveChannel',
  startTyping: 'StartTyping',
  stopTyping: 'StopTyping',
} as const;

export type RealtimeConnectionState =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'disconnected';

export interface WireChatTypingStarted {
  channelId: string;
  userId: string;
}

export interface WireChatMessageCreated {
  id: string;
  channelId: string;
  authorUserId: string;
  body: string | null;
  parentMessageId: string | null;
  replyCount: number;
  editedAtUtc: string | null;
  deletedAtUtc: string | null;
  createdAtUtc: string;
  attachments: unknown[];
  reactions: unknown[];
  isPinned: boolean;
  pinnedByUserId: string | null;
  pinnedAtUtc: string | null;
}

export interface WireChatChannelMemberRead {
  channelId: string;
  userId: string;
  lastReadMessageId: string;
}

export interface WireChatChannelRead {
  channelId: string;
  lastReadMessageId: string;
}

export interface PresenceEntry {
  userId: string;
  isOnline: boolean;
  lastSeenAtUtc: string | null;
}
