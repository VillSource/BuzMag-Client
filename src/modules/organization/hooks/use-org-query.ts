import { useCallback, useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { normalizeWorkspaceSearch, type WorkspaceSearch } from '@/core/utils/nav-model';

export interface OrgTenantScope {
  tenantId: string | null;
  language: string;
  effectiveUserId: string;
}

export function useOrgScope(): OrgTenantScope {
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
export function scopedQueryOptions<
  TOptions extends { queryKey: QueryKey },
>(scope: OrgTenantScope, options: TOptions): TOptions {
  return {
    ...options,
    queryKey: [scope, ...options.queryKey] as unknown as TOptions['queryKey'],
  };
}

export function useOrgInvalidate() {
  const queryClient = useQueryClient();

  return useCallback(
    (urlPrefix = '/api/v1/organizations') =>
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

export function useOrgSearchNav(
  moduleId: string,
  menuId: string,
  _search: WorkspaceSearch,
) {
  const navigate = useNavigate();

  return useCallback(
    (patch: Partial<WorkspaceSearch>, replace = true) => {
      navigate({
        to: '/$moduleId/$menuId',
        params: { moduleId, menuId },
        search: (prev) => normalizeWorkspaceSearch({ ...prev, ...patch }),
        replace,
      });
    },
    [navigate, moduleId, menuId],
  );
}
