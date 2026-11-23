import { useCallback, useMemo } from 'react';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';

export interface TenantQueryScope {
  tenantId: string | null;
  language: string;
  effectiveUserId: string;
}

/**
 * Returns the active tenant, language, and effective user scope used to isolate
 * TanStack Query caches across tenant switches and user impersonation.
 */
export function useTenantScope(): TenantQueryScope {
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

/**
 * Prepends the active tenant, language, and effective user to a Kubb-generated
 * queryOptions object so TanStack Query caches are strictly isolated per tenant/user.
 */
export function scopedQueryOptions<TOptions extends { queryKey: QueryKey }>(
  scope: TenantQueryScope,
  options: TOptions,
): TOptions {
  return {
    ...options,
    queryKey: [scope, ...options.queryKey] as unknown as TOptions['queryKey'],
  };
}

/**
 * Invalidates all scoped or unscoped queries whose key contains a `{ url }`
 * segment starting with the given URL prefix.
 */
export function useScopedInvalidate() {
  const queryClient = useQueryClient();

  return useCallback(
    (urlPrefix: string) =>
      queryClient.invalidateQueries({
        predicate: (query) => {
          const key = query.queryKey;
          return key.some(
            (segment) =>
              typeof segment === 'object' &&
              segment !== null &&
              'url' in segment &&
              typeof (segment as { url?: unknown }).url === 'string' &&
              (segment as { url: string }).url.startsWith(urlPrefix),
          );
        },
      }),
    [queryClient],
  );
}
