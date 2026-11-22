import { useCallback, useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { normalizeWorkspaceSearch, type WorkspaceSearch } from '@/core/utils/nav-model';

export interface ChatTenantScope {
  tenantId: string;
  language: string;
  effectiveUserId: string;
}

export function useChatScope(): ChatTenantScope {
  const tenantId = useShellConfigStore((state) => state.tenantId);
  const language = useShellConfigStore((state) => state.language);
  const impersonatedUserId = useShellConfigStore((state) => state.impersonatedUserId);
  const userId = useShellConfigStore((state) => state.user?.id ?? 'anonymous');
  const effectiveUserId = impersonatedUserId ?? userId;

  return useMemo(
    () => ({ tenantId, language, effectiveUserId }),
    [tenantId, language, effectiveUserId],
  );
}

export const chatQueryKeys = {
  myChannels: (scope: ChatTenantScope) =>
    [scope, { url: '/api/v1/chat/channels' }] as const,
  discoverChannels: (scope: ChatTenantScope, search: string) =>
    [scope, { url: '/api/v1/chat/channels/discover' }, { search }] as const,
  channelDetail: (scope: ChatTenantScope, channelId: string) =>
    [scope, { url: '/api/v1/chat/channels/:id', params: { id: channelId } }] as const,
  channelMessages: (scope: ChatTenantScope, channelId: string) =>
    [scope, { url: '/api/v1/chat/channels/:id/messages', params: { id: channelId } }] as const,
  messageReplies: (scope: ChatTenantScope, parentMessageId: string) =>
    [scope, { url: '/api/v1/chat/messages/:id/replies', params: { id: parentMessageId } }] as const,
  pinnedMessages: (scope: ChatTenantScope, channelId: string) =>
    [scope, { url: '/api/v1/chat/channels/:id/pinned', params: { id: channelId } }] as const,
  searchMessages: (scope: ChatTenantScope, q: string, channelId?: string) =>
    [scope, { url: '/api/v1/chat/search' }, { q, channelId: channelId ?? null }] as const,
  attachmentUrl: (scope: ChatTenantScope, fileAssetId: string, inline: boolean) =>
    [scope, { url: '/api/v1/files/:id/url', params: { id: fileAssetId } }, { inline }] as const,
};

export function scopedChatQueryOptions<TOptions extends { queryKey: QueryKey }>(
  scope: ChatTenantScope,
  options: TOptions,
): TOptions {
  return {
    ...options,
    queryKey: [scope, ...options.queryKey] as unknown as TOptions['queryKey'],
  };
}

export function useChatInvalidate() {
  const queryClient = useQueryClient();

  return useCallback(
    (urlPrefix = '/api/v1/chat') =>
      queryClient.invalidateQueries({
        predicate: (query) =>
          query.queryKey.some(
            (segment) =>
              typeof segment === 'object' &&
              segment !== null &&
              'url' in segment &&
              typeof (segment as { url?: unknown }).url === 'string' &&
              (segment as { url: string }).url.startsWith(urlPrefix),
          ),
      }),
    [queryClient],
  );
}

export function useChatSearchNav() {
  const navigate = useNavigate();

  return useCallback(
    (patch: Partial<WorkspaceSearch>, replace = true) => {
      navigate({
        to: '/$moduleId/$menuId',
        params: { moduleId: 'chat', menuId: 'workspace' },
        search: (prev) => normalizeWorkspaceSearch({ ...prev, ...patch }),
        replace,
      });
    },
    [navigate],
  );
}
