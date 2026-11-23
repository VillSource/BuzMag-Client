import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'sonner';
import { useScopedInvalidate, useTenantScope } from '@/core/api/scoped-query';
import { clampGridPageSize, type DataGridPaginationState } from '@/core/components/ui/data-grid';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { normalizeWorkspaceSearch, type WorkspaceSearch } from '@/core/utils/nav-model';
import { useHrmStore, type HrmFeatureKey } from '@/modules/hrm/stores/use-hrm-store';

export interface HrmMutationMessages {
  success: string;
  failure: string;
}

export function useHrmMutationHandlers(urlPrefixes: string | readonly string[]) {
  const invalidate = useScopedInvalidate();
  const prefixes = typeof urlPrefixes === 'string' ? [urlPrefixes] : urlPrefixes;
  const serialized = prefixes.join('|');

  return useCallback(
    (messages: HrmMutationMessages, onDone?: () => void) => ({
      onSuccess: () => {
        toast.success(messages.success);
        onDone?.();
        for (const prefix of serialized.split('|')) {
          if (prefix) void invalidate(prefix);
        }
      },
      onError: (error: unknown) => {
        toast.error(error instanceof Error ? error.message : messages.failure);
      },
    }),
    [invalidate, serialized],
  );
}

export function useHrmPage(
  feature: HrmFeatureKey,
  { module, menu, search }: Pick<WorkspacePageProps, 'module' | 'menu' | 'search'>,
  defaultPageSize = 15,
) {
  const navigate = useNavigate();
  const scope = useTenantScope();

  const viewState = useHrmStore((state) => state.views[feature]);
  const setStorePageNumber = useHrmStore((state) => state.setPageNumber);
  const setStorePageSize = useHrmStore((state) => state.setPageSize);

  const pageNumber = viewState?.pageNumber ?? 1;
  const pageSize = viewState?.pageSize ?? defaultPageSize;

  const setPageNumber = useCallback(
    (page: number) => setStorePageNumber(feature, page),
    [feature, setStorePageNumber],
  );
  const setPageSize = useCallback(
    (size: number) => setStorePageSize(feature, size),
    [feature, setStorePageSize],
  );

  const updateSearch = useCallback(
    (patch: Partial<WorkspaceSearch>, replace = true) => {
      navigate({
        to: '/$moduleId/$menuId',
        params: { moduleId: module.id, menuId: menu.id },
        search: (prev) => normalizeWorkspaceSearch({ ...prev, ...patch }),
        replace,
      });
    },
    [navigate, module.id, menu.id],
  );

  const applyFilterPatch = useCallback(
    (patch: Partial<WorkspaceSearch>) => {
      setPageNumber(1);
      updateSearch(patch, true);
    },
    [setPageNumber, updateSearch],
  );

  const [keyword, setKeyword] = useState(search.q ?? '');

  useEffect(() => {
    setKeyword(search.q ?? '');
  }, [search.q]);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = keyword.trim();
      const current = (search.q ?? '').trim();
      if (next !== current) {
        setPageNumber(1);
        updateSearch({ q: next || undefined }, true);
      }
    }, 220);
    return () => window.clearTimeout(timer);
  }, [keyword, search.q, setPageNumber, updateSearch]);

  const toGridPagination = useCallback(
    (paged?: {
      totalCount?: number | string | bigint;
      totalPages?: number | string | bigint;
    }): DataGridPaginationState => ({
      pageNumber,
      pageSize: clampGridPageSize(pageSize),
      totalCount: Number(paged?.totalCount ?? 0),
      totalPages: Math.max(1, Number(paged?.totalPages ?? 1)),
      onPageChange: setPageNumber,
      onPageSizeChange: setPageSize,
    }),
    [pageNumber, pageSize, setPageNumber, setPageSize],
  );

  const copyDeepLink = useCallback(() => {
    if (typeof window === 'undefined' || !navigator.clipboard) return;
    void navigator.clipboard.writeText(window.location.href);
    toast.success('Deep link copied', { description: window.location.pathname + window.location.search });
  }, []);

  return {
    scope,
    updateSearch,
    applyFilterPatch,
    toGridPagination,
    copyDeepLink,
    pageNumber,
    pageSize,
    setPageNumber,
    setPageSize,
    keyword,
    setKeyword,
  };
}
