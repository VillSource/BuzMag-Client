import type { AppLanguage } from '@/core/api/contracts';
import type { ResolvedUser } from '@/core/identity/identity.types';
import type { PresenceEntry } from '@/core/realtime/realtime-contracts';
import { formatDate } from '@/core/utils/format';
import type {
  ChatChannel,
  ChatMessage,
  ChatMessageVM,
} from '@/modules/chat/types/chat.types';

export function resolveChannelDisplay(
  channel: ChatChannel,
  currentUserId: string,
  getUser: (id: string) => ResolvedUser,
  presenceByUserId: Record<string, PresenceEntry>,
): {
  displayTitle: string;
  peerUsers: ResolvedUser[];
  isOnline: boolean;
} {
  if (!channel.isDirectMessage) {
    return {
      displayTitle: channel.name,
      peerUsers: [],
      isOnline: false,
    };
  }

  const peerIds = channel.memberUserIds.filter((id) => id !== currentUserId);
  const peerUsers = peerIds.map((id) => getUser(id));
  const resolvedNames = peerUsers
    .map((u) => u.displayName)
    .filter((name) => name && !name.startsWith('User '));

  const displayTitle =
    resolvedNames.length > 0
      ? resolvedNames.join(', ')
      : channel.name || peerUsers.map((u) => u.displayName).join(', ') || 'Direct Message';

  const isOnline =
    channel.kind === 'dm' && peerIds[0]
      ? Boolean(presenceByUserId[peerIds[0]]?.isOnline)
      : peerIds.some((id) => Boolean(presenceByUserId[id]?.isOnline));

  return { displayTitle, peerUsers, isOnline };
}

function getCalendarDayKey(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso.slice(0, 10);
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(
    date.getDate(),
  ).padStart(2, '0')}`;
}

function formatDayDivider(
  iso: string,
  language: AppLanguage,
  todayLabel: string,
  yesterdayLabel: string,
): string {
  const now = new Date();
  const todayKey = getCalendarDayKey(now.toISOString());
  const yest = new Date(now.getTime() - 86_400_000);
  const yesterdayKey = getCalendarDayKey(yest.toISOString());
  const targetKey = getCalendarDayKey(iso);

  if (targetKey === todayKey) return todayLabel;
  if (targetKey === yesterdayKey) return yesterdayLabel;
  return formatDate(iso, language, 'medium');
}

export function buildMessageViewModels(params: {
  messages: readonly ChatMessage[];
  channel: ChatChannel | undefined;
  currentUserId: string;
  language: AppLanguage;
  todayLabel: string;
  yesterdayLabel: string;
  readReceipts: Record<string, string>;
  getUser: (id: string) => ResolvedUser;
  canModerate: boolean;
  isImpersonating: boolean;
}): ChatMessageVM[] {
  const {
    messages,
    channel,
    currentUserId,
    language,
    todayLabel,
    yesterdayLabel,
    readReceipts,
    getUser,
    canModerate,
    isImpersonating,
  } = params;

  // Map messageId -> list of readers whose lastReadMessageId points to this message
  const readersByMessageId = new Map<string, ResolvedUser[]>();
  for (const [uid, msgId] of Object.entries(readReceipts)) {
    if (!msgId || uid === currentUserId) continue;
    const list = readersByMessageId.get(msgId) ?? [];
    list.push(getUser(uid));
    readersByMessageId.set(msgId, list);
  }

  // Locate unread divider index (first message after channel.lastReadMessageId)
  let unreadStartIndex = -1;
  if (channel && channel.unreadCount > 0) {
    if (channel.lastReadMessageId) {
      const idx = messages.findIndex((m) => m.id === channel.lastReadMessageId);
      if (idx !== -1 && idx + 1 < messages.length) {
        unreadStartIndex = idx + 1;
      }
    } else if (messages.length > 0) {
      unreadStartIndex = Math.max(0, messages.length - channel.unreadCount);
    }
  }

  return messages.map((message, index) => {
    const prev = index > 0 ? messages[index - 1] : undefined;
    const dayKey = getCalendarDayKey(message.createdAtUtc);
    const prevDayKey = prev ? getCalendarDayKey(prev.createdAtUtc) : null;
    const showDayDivider = dayKey !== prevDayKey;

    const prevTime = prev ? new Date(prev.createdAtUtc).getTime() : 0;
    const currTime = new Date(message.createdAtUtc).getTime();
    const isGroupedWithPrev =
      Boolean(prev) &&
      !showDayDivider &&
      index !== unreadStartIndex &&
      prev?.authorUserId === message.authorUserId &&
      !prev?.isDeleted &&
      currTime - prevTime <= 5 * 60_000;

    const isOwn = message.authorUserId === currentUserId;
    const canWrite = !isImpersonating && !channel?.isArchived;

    return {
      message,
      author: getUser(message.authorUserId),
      isOwn,
      isGroupedWithPrev,
      dateDividerLabel: showDayDivider
        ? formatDayDivider(message.createdAtUtc, language, todayLabel, yesterdayLabel)
        : null,
      showUnreadDivider: index === unreadStartIndex,
      seenBy: readersByMessageId.get(message.id) ?? [],
      canEdit: canWrite && isOwn && !message.isDeleted,
      canDelete: canWrite && (isOwn || canModerate) && !message.isDeleted,
      canPin: canWrite && !message.isDeleted && !message.parentMessageId,
    };
  });
}
