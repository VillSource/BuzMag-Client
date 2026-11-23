import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import {
  scopedQueryOptions,
  useScopedInvalidate,
  useTenantScope,
  type TenantQueryScope,
} from '@/core/api/scoped-query';
import { normalizeWorkspaceSearch, type WorkspaceSearch } from '@/core/utils/nav-model';

export type OrgTenantScope = TenantQueryScope;
export const useOrgScope = useTenantScope;
export { scopedQueryOptions };

export function useOrgInvalidate() {
  const invalidate = useScopedInvalidate();
  return useCallback(
    (urlPrefix = '/api/v1/organizations') => invalidate(urlPrefix),
    [invalidate],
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
