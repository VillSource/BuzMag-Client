import type { InfiniteData, QueryClient } from '@tanstack/react-query';
import { useNotificationStore } from '@/core/store/use-notification-store';
import type { ChatTenantScope } from '@/modules/chat/hooks/use-chat-scope';
import { chatQueryKeys } from '@/modules/chat/hooks/use-chat-scope';
import type {
  ChatChannel,
  ChatCursorPage,
  ChatMessage,
  ChatPagedList,
} from '@/modules/chat/types/chat.types';

export type ChatMessagesInfiniteData = InfiniteData<
  ChatCursorPage<ChatMessage>,
  unknown
>;

export function syncChatBadgeFromChannels(channels: readonly ChatChannel[]): void {
  const totalUnread = channels.reduce(
    (sum, ch) => sum + (ch.isArchived ? 0 : Math.max(0, ch.unreadCount)),
    0,
  );
  useNotificationStore.getState().setBadge('badge:chat', totalUnread);
}

export function flattenMessagePages(
  data: ChatMessagesInfiniteData | undefined,
): ChatMessage[] {
  if (!data?.pages?.length) return [];
  const seen = new Set<string>();
  const out: ChatMessage[] = [];
  // Page 0 is newest; older pages are appended after Page 0
  for (let i = data.pages.length - 1; i >= 0; i -= 1) {
    const page = data.pages[i];
    if (!page) continue;
    for (const msg of page.items) {
      const dedupeKey = msg.id || msg.clientTempId;
      if (dedupeKey && seen.has(dedupeKey)) continue;
      if (dedupeKey) seen.add(dedupeKey);
      out.push(msg);
    }
  }
  return out;
}

export function upsertMessageInInfiniteCache(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  incoming: ChatMessage,
): void {
  queryClient.setQueryData<ChatMessagesInfiniteData>(queryKey, (prev) => {
    if (!prev || prev.pages.length === 0) {
      return {
        pages: [{ items: [incoming], nextCursor: null, hasMore: false }],
        pageParams: [undefined],
      };
    }

    let replaced = false;
    const nextPages = prev.pages.map((page) => {
      const nextItems = page.items.map((item) => {
        const matchesId = Boolean(incoming.id && item.id === incoming.id);
        const matchesTempId = Boolean(
          incoming.clientTempId && item.clientTempId === incoming.clientTempId,
        );
        const matchesPendingEcho =
          item.status === 'sending' &&
          item.authorUserId === incoming.authorUserId &&
          item.body === incoming.body &&
          item.parentMessageId === incoming.parentMessageId;

        if (matchesId || matchesTempId || matchesPendingEcho) {
          replaced = true;
          return { ...incoming, clientTempId: item.clientTempId ?? incoming.clientTempId, status: 'sent' as const };
        }
        return item;
      });
      return { ...page, items: nextItems };
    });

    if (!replaced) {
      const first = nextPages[0];
      nextPages[0] = {
        ...first,
        items: [...first.items, incoming],
      };
    }

    return { ...prev, pages: nextPages };
  });
}

export function updateMessageInInfiniteCache(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  messageId: string,
  updater: (msg: ChatMessage) => ChatMessage,
): void {
  queryClient.setQueryData<ChatMessagesInfiniteData>(queryKey, (prev) => {
    if (!prev) return prev;
    let changed = false;
    const nextPages = prev.pages.map((page) => {
      const nextItems = page.items.map((item) => {
        if (item.id !== messageId) return item;
        changed = true;
        return updater(item);
      });
      return { ...page, items: nextItems };
    });
    return changed ? { ...prev, pages: nextPages } : prev;
  });
}

export function removePendingMessageFromCache(
  queryClient: QueryClient,
  queryKey: readonly unknown[],
  clientTempId: string,
): void {
  queryClient.setQueryData<ChatMessagesInfiniteData>(queryKey, (prev) => {
    if (!prev) return prev;
    return {
      ...prev,
      pages: prev.pages.map((page) => ({
        ...page,
        items: page.items.filter((m) => m.clientTempId !== clientTempId),
      })),
    };
  });
}

export function patchChannelInListCache(
  queryClient: QueryClient,
  scope: ChatTenantScope,
  channelId: string,
  updater: (ch: ChatChannel) => ChatChannel,
): void {
  queryClient.setQueryData<ChatPagedList<ChatChannel>>(
    chatQueryKeys.myChannels(scope),
    (prev) => {
      if (!prev) return prev;
      let changed = false;
      const items = prev.items.map((ch) => {
        if (ch.id !== channelId) return ch;
        changed = true;
        return updater(ch);
      });
      if (!changed) return prev;
      syncChatBadgeFromChannels(items);
      return { ...prev, items };
    },
  );
}
