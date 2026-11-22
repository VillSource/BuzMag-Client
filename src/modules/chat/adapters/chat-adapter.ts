import type {
  ChatAttachment,
  ChatChannel,
  ChatChannelKind,
  ChatChannelRole,
  ChatCursorPage,
  ChatMember,
  ChatMessage,
  ChatPagedList,
  ChatReactionGroup,
  ChatSearchHit,
} from '@/modules/chat/types/chat.types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function unwrapEnvelope(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  if ('data' in raw && raw.data !== undefined && raw.data !== null) return raw.data;
  if ('result' in raw && raw.result !== undefined && raw.result !== null) return raw.result;
  if ('value' in raw && raw.value !== undefined && raw.value !== null) return raw.value;
  return raw;
}

function asRecord(raw: unknown): Record<string, unknown> {
  return isRecord(raw) ? raw : {};
}

function pickString(rec: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === 'string') return val;
  }
  return null;
}

function pickNonEmptyString(rec: Record<string, unknown>, ...keys: string[]): string | null {
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === 'string' && val.trim().length > 0) return val;
  }
  return null;
}

function pickBoolean(rec: Record<string, unknown>, ...keys: string[]): boolean | null {
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === 'boolean') return val;
  }
  return null;
}

function pickNumber(rec: Record<string, unknown>, ...keys: string[]): number | null {
  for (const key of keys) {
    const val = rec[key];
    if (typeof val === 'number' && Number.isFinite(val)) return val;
    if (typeof val === 'string' && val.trim().length > 0) {
      const parsed = Number(val);
      if (Number.isFinite(parsed)) return parsed;
    }
  }
  return null;
}

function pickArray(rec: Record<string, unknown>, ...keys: string[]): unknown[] {
  for (const key of keys) {
    const val = rec[key];
    if (Array.isArray(val)) return val;
  }
  return [];
}

function normalizeRole(raw: unknown): ChatChannelRole {
  if (typeof raw !== 'string') return 'member';
  const lower = raw.toLowerCase();
  if (lower === 'owner') return 'owner';
  if (lower === 'admin') return 'admin';
  if (lower === 'moderator' || lower === 'mod') return 'moderator';
  return 'member';
}

function normalizeAttachment(raw: unknown): ChatAttachment | null {
  const rec = asRecord(raw);
  const url = pickString(rec, 'url', 'Url', 'downloadUrl', 'DownloadUrl') ?? '';
  const fileAssetId = pickNonEmptyString(rec, 'fileAssetId', 'FileAssetId', 'assetId', 'AssetId');
  const fileName = pickNonEmptyString(rec, 'fileName', 'FileName', 'name', 'Name') ?? 'attachment';
  if (!url && !fileAssetId && !fileName) return null;

  return {
    id: pickNonEmptyString(rec, 'id', 'Id') ?? undefined,
    fileAssetId,
    url,
    contentType:
      pickNonEmptyString(rec, 'contentType', 'ContentType', 'mimeType', 'MimeType') ??
      'application/octet-stream',
    fileName,
    sizeBytes: pickNumber(rec, 'sizeBytes', 'SizeBytes', 'size', 'Size') ?? 0,
  };
}

export function normalizeReactions(
  rawReactions: unknown[],
  currentUserId: string,
): ChatReactionGroup[] {
  if (rawReactions.length === 0) return [];

  const first = asRecord(rawReactions[0]);
  // Grouped format: [{ emoji, count, userIds, reactedByMe }]
  if ('count' in first || 'Count' in first || 'userIds' in first || 'UserIds' in first) {
    return rawReactions
      .map((entry): ChatReactionGroup | null => {
        const rec = asRecord(entry);
        const emoji = pickNonEmptyString(rec, 'emoji', 'Emoji');
        if (!emoji) return null;
        const userIds = pickArray(rec, 'userIds', 'UserIds').filter(
          (u): u is string => typeof u === 'string' && u.length > 0,
        );
        const count = pickNumber(rec, 'count', 'Count') ?? userIds.length;
        const explicitMe = pickBoolean(rec, 'reactedByMe', 'ReactedByMe');
        const reactedByMe =
          explicitMe !== null ? explicitMe : userIds.includes(currentUserId);
        return { emoji, count: Math.max(count, userIds.length), reactedByMe, userIds };
      })
      .filter((r): r is ChatReactionGroup => r !== null && r.count > 0);
  }

  // Flat row format: [{ emoji, userId }]
  const map = new Map<string, Set<string>>();
  for (const row of rawReactions) {
    const rec = asRecord(row);
    const emoji = pickNonEmptyString(rec, 'emoji', 'Emoji');
    if (!emoji) continue;
    let users = map.get(emoji);
    if (!users) {
      users = new Set();
      map.set(emoji, users);
    }
    const uid = pickNonEmptyString(rec, 'userId', 'UserId', 'authorUserId');
    if (uid) users.add(uid);
  }

  return Array.from(map.entries()).map(([emoji, users]) => {
    const userIds = Array.from(users);
    return {
      emoji,
      count: userIds.length || 1,
      reactedByMe: userIds.includes(currentUserId),
      userIds,
    };
  });
}

export function normalizeMessage(raw: unknown, currentUserId: string): ChatMessage {
  const payload = unwrapEnvelope(raw);
  const rec = typeof payload === 'string' ? { id: payload } : asRecord(payload);

  const id = pickNonEmptyString(rec, 'id', 'Id', 'messageId', 'MessageId') ?? '';
  const channelId = pickNonEmptyString(rec, 'channelId', 'ChannelId') ?? '';
  const parentMessageId = pickNonEmptyString(rec, 'parentMessageId', 'ParentMessageId');
  const authorUserId =
    pickNonEmptyString(rec, 'authorUserId', 'AuthorUserId', 'authorId', 'AuthorId', 'userId', 'UserId') ??
    '';
  const body = pickString(rec, 'body', 'Body', 'content', 'Content') ?? '';
  const editedAtUtc = pickNonEmptyString(rec, 'editedAtUtc', 'EditedAtUtc', 'editedAt', 'EditedAt');
  const deletedAtUtc = pickNonEmptyString(rec, 'deletedAtUtc', 'DeletedAtUtc', 'deletedAt', 'DeletedAt');
  const createdAtUtc =
    pickNonEmptyString(rec, 'createdAtUtc', 'CreatedAtUtc', 'createdAt', 'CreatedAt') ??
    new Date().toISOString();
  const pinnedAtUtc = pickNonEmptyString(rec, 'pinnedAtUtc', 'PinnedAtUtc', 'pinnedAt', 'PinnedAt');
  const pinnedByUserId = pickNonEmptyString(rec, 'pinnedByUserId', 'PinnedByUserId', 'pinnedBy', 'PinnedBy');

  const isDeleted =
    pickBoolean(rec, 'isDeleted', 'IsDeleted') ?? Boolean(deletedAtUtc);
  const isEdited =
    pickBoolean(rec, 'isEdited', 'IsEdited') ?? Boolean(editedAtUtc);
  const isPinned =
    pickBoolean(rec, 'isPinned', 'IsPinned') ?? Boolean(pinnedAtUtc);

  const attachments = pickArray(rec, 'attachments', 'Attachments')
    .map(normalizeAttachment)
    .filter((a): a is ChatAttachment => a !== null);

  const reactions = normalizeReactions(
    pickArray(rec, 'reactions', 'Reactions'),
    currentUserId,
  );

  return {
    id,
    channelId,
    parentMessageId,
    authorUserId,
    body,
    attachments,
    reactions,
    isPinned,
    pinnedAtUtc,
    pinnedByUserId,
    isEdited,
    editedAtUtc,
    isDeleted,
    deletedAtUtc,
    replyCount: pickNumber(rec, 'replyCount', 'ReplyCount') ?? 0,
    lastReplyAt: pickNonEmptyString(rec, 'lastReplyAtUtc', 'LastReplyAtUtc', 'lastReplyAt', 'LastReplyAt'),
    createdAtUtc,
    status: 'sent',
  };
}

function normalizeMember(raw: unknown): ChatMember | null {
  if (typeof raw === 'string') {
    return { userId: raw, role: 'member', joinedAt: null, lastReadMessageId: null };
  }
  const rec = asRecord(raw);
  const userId = pickNonEmptyString(rec, 'userId', 'UserId', 'id', 'Id');
  if (!userId) return null;

  return {
    userId,
    role: normalizeRole(rec.role ?? rec.Role),
    joinedAt: pickNonEmptyString(rec, 'joinedAtUtc', 'JoinedAtUtc', 'joinedAt', 'JoinedAt'),
    lastReadMessageId: pickNonEmptyString(
      rec,
      'lastReadMessageId',
      'LastReadMessageId',
    ),
  };
}

export function normalizeChannel(raw: unknown, currentUserId: string): ChatChannel {
  const payload = unwrapEnvelope(raw);
  const rec = typeof payload === 'string' ? { id: payload } : asRecord(payload);

  const id = pickNonEmptyString(rec, 'id', 'Id', 'channelId', 'ChannelId') ?? '';
  const rawType = pickNonEmptyString(rec, 'kind', 'Kind', 'type', 'Type')?.toLowerCase() ?? '';
  const isDirectMessageExplicit = pickBoolean(
    rec,
    'isDirectMessage',
    'IsDirectMessage',
    'isDm',
    'IsDm',
  );
  const isDirectMessage =
    isDirectMessageExplicit ??
    (rawType === 'direct' ||
      rawType === 'dm' ||
      rawType === 'directmessage' ||
      rawType === 'group_dm' ||
      rawType === 'groupdm');

  const membersRaw = pickArray(rec, 'members', 'Members', 'participants', 'Participants');
  const members = membersRaw
    .map(normalizeMember)
    .filter((m): m is ChatMember => m !== null);

  const explicitMemberUserIds = pickArray(
    rec,
    'memberUserIds',
    'MemberUserIds',
    'memberIds',
    'MemberIds',
  ).filter((u): u is string => typeof u === 'string' && u.length > 0);
  const peerUserId = pickNonEmptyString(rec, 'peerUserId', 'PeerUserId', 'otherUserId', 'OtherUserId');
  const memberUserIds =
    explicitMemberUserIds.length > 0
      ? explicitMemberUserIds
      : members.length > 0
        ? members.map((m) => m.userId)
        : peerUserId
          ? [currentUserId, peerUserId]
          : [];

  const memberCount =
    pickNumber(rec, 'memberCount', 'MemberCount') ??
    Math.max(members.length, memberUserIds.length);

  let kind: ChatChannelKind = 'channel';
  if (isDirectMessage) {
    kind =
      rawType === 'group_dm' || rawType === 'groupdm' || memberCount > 2
        ? 'group_dm'
        : 'dm';
  }

  const archivedAtUtc = pickNonEmptyString(
    rec,
    'archivedAtUtc',
    'ArchivedAtUtc',
    'archivedAt',
    'ArchivedAt',
  );
  const isArchived =
    pickBoolean(rec, 'isArchived', 'IsArchived') ?? Boolean(archivedAtUtc);

  const myMember = members.find((m) => m.userId === currentUserId);
  const currentUserRole = normalizeRole(
    rec.currentUserRole ?? rec.CurrentUserRole ?? myMember?.role,
  );
  const lastMsgRec = asRecord(rec.lastMessage ?? rec.LastMessage);

  return {
    id,
    name: pickNonEmptyString(rec, 'name', 'Name') ?? (isDirectMessage ? 'Direct Message' : 'channel'),
    description: pickNonEmptyString(rec, 'description', 'Description'),
    isPrivate: pickBoolean(rec, 'isPrivate', 'IsPrivate') ?? isDirectMessage,
    isDirectMessage,
    kind,
    isArchived,
    archivedAtUtc,
    unreadCount: pickNumber(rec, 'unreadCount', 'UnreadCount') ?? 0,
    lastMessageAt:
      pickNonEmptyString(
        rec,
        'lastMessageAtUtc',
        'LastMessageAtUtc',
        'lastMessageAt',
        'LastMessageAt',
        'updatedAtUtc',
        'UpdatedAtUtc',
      ) ?? pickNonEmptyString(lastMsgRec, 'createdAtUtc', 'CreatedAtUtc', 'createdAt'),
    lastMessagePreview:
      pickNonEmptyString(
        rec,
        'lastMessagePreview',
        'LastMessagePreview',
        'lastMessageBody',
        'LastMessageBody',
      ) ?? pickNonEmptyString(lastMsgRec, 'body', 'Body', 'content'),
    lastReadMessageId:
      pickNonEmptyString(rec, 'lastReadMessageId', 'LastReadMessageId') ??
      myMember?.lastReadMessageId ??
      null,
    memberCount,
    memberUserIds,
    members,
    currentUserRole,
    createdAt:
      pickNonEmptyString(rec, 'createdAtUtc', 'CreatedAtUtc', 'createdAt', 'CreatedAt') ??
      new Date().toISOString(),
  };
}

export function normalizeChannelList(
  raw: unknown,
  currentUserId: string,
): ChatPagedList<ChatChannel> {
  const payload = unwrapEnvelope(raw);
  if (Array.isArray(payload)) {
    const items = payload.map((item) => normalizeChannel(item, currentUserId));
    return { items, page: 1, pageSize: items.length || 50, totalCount: items.length, hasMore: false };
  }
  const rec = asRecord(payload);
  const rawItems = pickArray(rec, 'items', 'Items', 'channels', 'Channels');
  const items = rawItems.map((item) => normalizeChannel(item, currentUserId));
  const page = pickNumber(rec, 'page', 'Page', 'pageNumber', 'PageNumber') ?? 1;
  const pageSize = pickNumber(rec, 'pageSize', 'PageSize') ?? (items.length || 50);
  const totalCount = pickNumber(rec, 'totalCount', 'TotalCount') ?? items.length;
  const hasMore =
    pickBoolean(rec, 'hasMore', 'HasMore', 'hasNextPage', 'HasNextPage') ??
    page * pageSize < totalCount;

  return { items, page, pageSize, totalCount, hasMore };
}

export function normalizeMessagePage(
  raw: unknown,
  currentUserId: string,
): ChatCursorPage<ChatMessage> {
  const payload = unwrapEnvelope(raw);
  if (Array.isArray(payload)) {
    const items = payload
      .map((item) => normalizeMessage(item, currentUserId))
      .sort((a, b) => a.createdAtUtc.localeCompare(b.createdAtUtc));
    return { items, nextCursor: null, hasMore: false };
  }

  const rec = asRecord(payload);
  const rawItems = pickArray(rec, 'items', 'Items', 'messages', 'Messages', 'replies', 'Replies');
  const items = rawItems
    .map((item) => normalizeMessage(item, currentUserId))
    .sort((a, b) => a.createdAtUtc.localeCompare(b.createdAtUtc));

  const explicitCursor = pickNonEmptyString(rec, 'nextCursor', 'NextCursor', 'cursor', 'Cursor');
  const hasMore = pickBoolean(rec, 'hasMore', 'HasMore', 'hasNext', 'HasNext') ?? Boolean(explicitCursor);
  const oldestId = items[0]?.id ?? null;

  return {
    items,
    nextCursor: hasMore ? (explicitCursor ?? oldestId) : null,
    hasMore,
  };
}

export function normalizePinnedMessages(
  raw: unknown,
  currentUserId: string,
): ChatMessage[] {
  const payload = unwrapEnvelope(raw);
  const rawItems = Array.isArray(payload)
    ? payload
    : pickArray(asRecord(payload), 'items', 'Items', 'messages', 'Messages');

  return rawItems
    .map((item) => normalizeMessage(item, currentUserId))
    .sort((a, b) => {
      const aTime = a.pinnedAtUtc ?? a.createdAtUtc;
      const bTime = b.pinnedAtUtc ?? b.createdAtUtc;
      return bTime.localeCompare(aTime);
    });
}

export function normalizeSearchResults(
  raw: unknown,
  currentUserId: string,
): ChatPagedList<ChatSearchHit> {
  const payload = unwrapEnvelope(raw);
  const rec = asRecord(payload);
  const rawItems = Array.isArray(payload)
    ? payload
    : pickArray(rec, 'items', 'Items', 'results', 'Results');

  const items: ChatSearchHit[] = rawItems.map((entry) => {
    const entryRec = asRecord(entry);
    const msgSource = 'message' in entryRec ? entryRec.message : entryRec;
    const message = normalizeMessage(msgSource, currentUserId);
    const channelId =
      pickNonEmptyString(entryRec, 'channelId', 'ChannelId') ?? message.channelId;
    const channelName =
      pickNonEmptyString(entryRec, 'channelName', 'ChannelName') ?? 'channel';
    const highlight = pickNonEmptyString(entryRec, 'highlight', 'Highlight') ?? undefined;
    return { message, channelId, channelName, highlight };
  });

  const page = pickNumber(rec, 'page', 'Page') ?? 1;
  const pageSize = pickNumber(rec, 'pageSize', 'PageSize') ?? 20;
  const totalCount = pickNumber(rec, 'totalCount', 'TotalCount') ?? items.length;
  const hasMore =
    pickBoolean(rec, 'hasMore', 'HasMore', 'hasNextPage', 'HasNextPage') ??
    page * pageSize < totalCount;

  return { items, page, pageSize, totalCount, hasMore };
}

export function normalizeUploadUrlResponse(raw: unknown): {
  fileAssetId: string | null;
  uploadUrl: string;
  publicUrl: string;
  headers: Record<string, string>;
} {
  const payload = unwrapEnvelope(raw);
  const rec = asRecord(payload);

  const fileAssetId = pickNonEmptyString(rec, 'fileAssetId', 'FileAssetId', 'id', 'Id');
  const uploadUrl =
    pickNonEmptyString(rec, 'uploadUrl', 'UploadUrl', 'presignedUrl', 'PresignedUrl', 'url', 'Url') ??
    '';
  const publicUrl =
    pickNonEmptyString(rec, 'publicUrl', 'PublicUrl', 'url', 'Url') ?? uploadUrl;

  const rawHeaders = asRecord(rec.headers ?? rec.Headers);
  const headers: Record<string, string> = {};
  for (const [k, v] of Object.entries(rawHeaders)) {
    if (typeof v === 'string') headers[k] = v;
  }

  return { fileAssetId, uploadUrl, publicUrl, headers };
}

export function normalizeDownloadUrlResponse(raw: unknown): string | null {
  if (typeof raw === 'string') return raw;
  const payload = unwrapEnvelope(raw);
  if (typeof payload === 'string') return payload;
  const rec = asRecord(payload);
  return pickNonEmptyString(rec, 'url', 'Url', 'downloadUrl', 'DownloadUrl', 'presignedUrl', 'PresignedUrl');
}
