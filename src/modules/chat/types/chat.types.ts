import type { SendMessageAttachmentInput } from '@/core/api/generated/types/SendMessageAttachmentInput';
import type { ResolvedUser } from '@/core/identity/identity.types';

export type ChatChannelKind = 'channel' | 'dm' | 'group_dm';

export type ChatChannelRole = 'owner' | 'admin' | 'moderator' | 'member';

export interface ChatMember {
  userId: string;
  role: ChatChannelRole;
  joinedAt: string | null;
  lastReadMessageId: string | null;
}

export interface ChatChannel {
  id: string;
  name: string;
  description: string | null;
  isPrivate: boolean;
  isDirectMessage: boolean;
  kind: ChatChannelKind;
  isArchived: boolean;
  archivedAtUtc: string | null;
  unreadCount: number;
  lastMessageAt: string | null;
  lastMessagePreview: string | null;
  lastReadMessageId: string | null;
  memberCount: number;
  memberUserIds: string[];
  members: ChatMember[];
  currentUserRole: ChatChannelRole;
  createdAt: string;
}

export interface ChatAttachment {
  id?: string;
  fileAssetId: string | null;
  url: string;
  contentType: string;
  fileName: string;
  sizeBytes: number;
}

export interface ChatReactionGroup {
  emoji: string;
  count: number;
  reactedByMe: boolean;
  userIds: string[];
}

export interface ChatMessage {
  id: string;
  channelId: string;
  parentMessageId: string | null;
  authorUserId: string;
  body: string;
  attachments: ChatAttachment[];
  reactions: ChatReactionGroup[];
  isPinned: boolean;
  pinnedAtUtc: string | null;
  pinnedByUserId: string | null;
  isEdited: boolean;
  editedAtUtc: string | null;
  isDeleted: boolean;
  deletedAtUtc: string | null;
  replyCount: number;
  lastReplyAt: string | null;
  createdAtUtc: string;
  clientTempId?: string;
  status?: 'sending' | 'sent' | 'failed';
}

export interface ChatCursorPage<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ChatPagedList<T> {
  items: T[];
  page: number;
  pageSize: number;
  totalCount: number;
  hasMore: boolean;
}

export interface ChatSearchHit {
  message: ChatMessage;
  channelId: string;
  channelName: string;
  highlight?: string;
}

export type ChatRightPanelMode = 'info' | 'pins' | 'search';

export interface ChatStagedAttachment {
  localId: string;
  file: File;
  status: 'uploading' | 'ready' | 'error';
  previewUrl?: string;
  result?: SendMessageAttachmentInput;
  error?: string;
}

/* ------------------------------------------------------------------ *
 * View-Models passed from Smart Containers -> Pure Dumb Components
 * ------------------------------------------------------------------ */

export interface ChatChannelListItemVM {
  channel: ChatChannel;
  displayTitle: string;
  subtitle: string | null;
  peerUsers: ResolvedUser[];
  isOnline: boolean;
}

export interface ChatMemberVM {
  user: ResolvedUser;
  role: ChatChannelRole;
  isOnline: boolean;
  isSelf: boolean;
  canRemove: boolean;
}

export interface ChatMessageVM {
  message: ChatMessage;
  author: ResolvedUser;
  isOwn: boolean;
  isGroupedWithPrev: boolean;
  dateDividerLabel: string | null;
  showUnreadDivider: boolean;
  seenBy: ResolvedUser[];
  canEdit: boolean;
  canDelete: boolean;
  canPin: boolean;
}

export interface ChatPinVM {
  message: ChatMessage;
  author: ResolvedUser;
  pinnedBy: ResolvedUser | null;
  canUnpin: boolean;
}

export interface ChatSearchHitVM {
  hit: ChatSearchHit;
  author: ResolvedUser;
}

export type ChatConfirmAction =
  | { kind: 'delete-message'; messageId: string }
  | { kind: 'archive-channel'; channelId: string; channelName: string }
  | { kind: 'leave-channel'; channelId: string; channelName: string }
  | { kind: 'remove-member'; channelId: string; userId: string; userName: string };
