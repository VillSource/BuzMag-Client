import { useEffect } from 'react';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { resolveAttachmentUrl } from '@/modules/chat/api/chat-file-service';
import { chatService } from '@/modules/chat/api/chat-service';
import { chatQueryKeys, useChatScope } from '@/modules/chat/hooks/use-chat-scope';
import { useChatStore } from '@/modules/chat/stores/use-chat-store';
import { syncChatBadgeFromChannels } from '@/modules/chat/utils/chat-cache-helpers';

export function useMyChannelsQuery() {
  const scope = useChatScope();

  const query = useQuery({
    queryKey: chatQueryKeys.myChannels(scope),
    queryFn: ({ signal }) =>
      chatService.listMyChannels({
        tenantId: scope.tenantId,
        currentUserId: scope.effectiveUserId,
        signal,
      }),
    staleTime: 30_000,
  });

  useEffect(() => {
    if (query.data?.items) {
      syncChatBadgeFromChannels(query.data.items);
    }
  }, [query.data?.items]);

  return query;
}

export function useDiscoverChannelsQuery(search: string, enabled: boolean) {
  const scope = useChatScope();
  const trimmed = search.trim();

  return useQuery({
    queryKey: chatQueryKeys.discoverChannels(scope, trimmed),
    queryFn: ({ signal }) =>
      chatService.discoverChannels(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId, signal },
        trimmed,
      ),
    staleTime: 20_000,
    enabled,
  });
}

export function useChannelDetailQuery(channelId: string | undefined) {
  const scope = useChatScope();

  const query = useQuery({
    queryKey: chatQueryKeys.channelDetail(scope, channelId ?? ''),
    queryFn: ({ signal }) =>
      chatService.getChannelById(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId, signal },
        channelId ?? '',
      ),
    staleTime: 30_000,
    enabled: Boolean(channelId),
  });

  useEffect(() => {
    if (query.data?.id && query.data.members.length > 0) {
      useChatStore
        .getState()
        .hydrateChannelReadReceipts(query.data.id, query.data.members);
    }
  }, [query.data]);

  return query;
}

export function useChannelMessagesInfiniteQuery(channelId: string | undefined) {
  const scope = useChatScope();

  return useInfiniteQuery({
    queryKey: chatQueryKeys.channelMessages(scope, channelId ?? ''),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      chatService.listChannelMessages(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId, signal },
        channelId ?? '',
        pageParam,
        30,
      ),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    staleTime: 20_000,
    enabled: Boolean(channelId),
  });
}

export function useMessageRepliesInfiniteQuery(parentMessageId: string | undefined) {
  const scope = useChatScope();

  return useInfiniteQuery({
    queryKey: chatQueryKeys.messageReplies(scope, parentMessageId ?? ''),
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) =>
      chatService.listMessageReplies(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId, signal },
        parentMessageId ?? '',
        pageParam,
        30,
      ),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore && lastPage.nextCursor ? lastPage.nextCursor : undefined,
    staleTime: 20_000,
    enabled: Boolean(parentMessageId),
  });
}

export function usePinnedMessagesQuery(channelId: string | undefined, enabled: boolean) {
  const scope = useChatScope();

  return useQuery({
    queryKey: chatQueryKeys.pinnedMessages(scope, channelId ?? ''),
    queryFn: ({ signal }) =>
      chatService.listPinnedMessages(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId, signal },
        channelId ?? '',
      ),
    staleTime: 20_000,
    enabled: Boolean(channelId) && enabled,
  });
}

export function useSearchMessagesQuery(
  q: string,
  channelId: string | undefined,
  enabled: boolean,
) {
  const scope = useChatScope();
  const trimmed = q.trim();

  return useQuery({
    queryKey: chatQueryKeys.searchMessages(scope, trimmed, channelId),
    queryFn: ({ signal }) =>
      chatService.searchMessages(
        { tenantId: scope.tenantId, currentUserId: scope.effectiveUserId, signal },
        trimmed,
        channelId,
      ),
    staleTime: 15_000,
    enabled: enabled && trimmed.length > 0,
  });
}

export function useAttachmentInlineUrlQuery(
  fileAssetId: string | null,
  fallbackUrl: string,
  enabled: boolean,
) {
  const scope = useChatScope();

  return useQuery({
    queryKey: chatQueryKeys.attachmentUrl(scope, fileAssetId ?? fallbackUrl, true),
    queryFn: ({ signal }) =>
      resolveAttachmentUrl({
        fileAssetId,
        fallbackUrl,
        inline: true,
        signal,
      }),
    staleTime: 4 * 60_000,
    enabled: enabled && Boolean(fileAssetId || fallbackUrl),
  });
}
