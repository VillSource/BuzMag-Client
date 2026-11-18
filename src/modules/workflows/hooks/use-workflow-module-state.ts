import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useQueryClient, type QueryKey } from '@tanstack/react-query';
import { toast } from 'sonner';
import { clampGridPageSize } from '@/core/components/ui/data-grid';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { buildWorkspaceHref, normalizeWorkspaceSearch, type WorkspaceSearch } from '@/core/utils/nav-model';
import { useWorkflowsStore } from '@/modules/workflows/stores/use-workflows-store';

export interface WorkflowTenantScope {
  tenantId: string | null;
  language: string;
  effectiveUserId: string;
}

export function useWorkflowScope(): WorkflowTenantScope {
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
 * Prepends the active tenant, language, and effective user to Elsa queryOptions
 * so TanStack Query caches are strictly isolated per tenant/user.
 */
export function scopedWorkflowQueryOptions<TOptions extends { queryKey: QueryKey }>(
  scope: WorkflowTenantScope,
  options: TOptions,
): TOptions {
  return {
    ...options,
    queryKey: [scope, ...options.queryKey] as unknown as TOptions['queryKey'],
  };
}

export function useWorkflowInvalidate() {
  const queryClient = useQueryClient();

  return useCallback(
    (urlPrefix = '/api/v1/elsa') =>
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

export function useWorkflowSearchNav(moduleId: string, menuId: string) {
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

interface UseWorkflowModulePageOptions extends WorkspacePageProps {
  defaultPageSize?: number;
}

/**
 * Coordinates Workflows list state (URL search filters, 220ms debounced keyword,
 * RAM pagination, and tenant/user scoping).
 */
export function useWorkflowModulePage({
  module,
  menu,
  sectionId,
  search,
  defaultPageSize = 15,
}: UseWorkflowModulePageOptions) {
  const scope = useWorkflowScope();
  const scopeKey = `${scope.tenantId ?? 'none'}:${scope.effectiveUserId}`;
  const updateSearch = useWorkflowSearchNav(module.id, menu.id);

  const activeSectionId = search.section ?? sectionId;
  const activeSection =
    module.sections.find((entry) => entry.id === activeSectionId) ??
    module.sections.find((entry) => entry.id === sectionId);
  const sectionTitle = activeSection?.title ?? activeSectionId;

  const deepLinkHref = buildWorkspaceHref(module.id, menu.id, {
    ...search,
    section: activeSectionId,
  });

  const syncRouteState = useWorkflowsStore((state) => state.syncRouteState);
  const setFeaturePagination = useWorkflowsStore((state) => state.setFeaturePagination);
  const storedPagination = useWorkflowsStore((state) =>
    state.activeScopeKey === scopeKey ? state.paginationByFeature[menu.id] : undefined,
  );

  useEffect(() => {
    syncRouteState({
      scopeKey,
      sectionId: activeSectionId,
      featureId: menu.id,
      fullPath: deepLinkHref,
      search,
    });
  }, [syncRouteState, scopeKey, activeSectionId, menu.id, deepLinkHref, search]);

  const pageNumber = storedPagination?.pageNumber ?? 1;
  const pageSize = clampGridPageSize(storedPagination?.pageSize ?? defaultPageSize);

  const setPageNumber = useCallback(
    (nextPage: number | ((prev: number) => number)) => {
      const current =
        useWorkflowsStore.getState().activeScopeKey === scopeKey
          ? (useWorkflowsStore.getState().paginationByFeature[menu.id]?.pageNumber ?? 1)
          : 1;
      const resolved = typeof nextPage === 'function' ? nextPage(current) : nextPage;
      setFeaturePagination(scopeKey, menu.id, { pageNumber: Math.max(1, resolved) }, defaultPageSize);
    },
    [setFeaturePagination, scopeKey, menu.id, defaultPageSize],
  );

  const setPageSize = useCallback(
    (nextSize: number) => {
      setFeaturePagination(
        scopeKey,
        menu.id,
        { pageSize: clampGridPageSize(nextSize), pageNumber: 1 },
        defaultPageSize,
      );
    },
    [setFeaturePagination, scopeKey, menu.id, defaultPageSize],
  );

  const [keyword, setKeywordState] = useState(search.q ?? '');
  const lastCommittedQRef = useRef(search.q ?? '');

  useEffect(() => {
    const incomingQ = search.q ?? '';
    lastCommittedQRef.current = incomingQ;
    setKeywordState(incomingQ);
  }, [search.q]);

  useEffect(() => {
    const trimmed = keyword.trim();
    if (trimmed === lastCommittedQRef.current) return;
    const timer = window.setTimeout(() => {
      lastCommittedQRef.current = trimmed;
      updateSearch({ q: trimmed || undefined }, true);
      setFeaturePagination(scopeKey, menu.id, { pageNumber: 1 }, defaultPageSize);
    }, 220);
    return () => window.clearTimeout(timer);
  }, [keyword, updateSearch, setFeaturePagination, scopeKey, menu.id, defaultPageSize]);

  const setKeyword = useCallback((next: string) => {
    setKeywordState(next);
  }, []);

  const copyDeepLink = useCallback(() => {
    if (typeof window === 'undefined') return;
    const url = window.location.origin + deepLinkHref;
    void navigator.clipboard
      .writeText(url)
      .then(() => toast.success('Deep link copied', { description: deepLinkHref }))
      .catch(() => toast.error('Clipboard unavailable'));
  }, [deepLinkHref]);

  const applyFilterPatch = useCallback(
    (patch: Partial<WorkspaceSearch>, replace = true) => {
      updateSearch(patch, replace);
      setFeaturePagination(scopeKey, menu.id, { pageNumber: 1 }, defaultPageSize);
    },
    [updateSearch, setFeaturePagination, scopeKey, menu.id, defaultPageSize],
  );

  return {
    scope,
    scopeKey,
    activeSectionId,
    sectionTitle,
    eyebrow: `${module.title} · ${sectionTitle}`,
    deepLinkHref,
    copyDeepLink,
    updateSearch,
    applyFilterPatch,
    pageNumber,
    setPageNumber,
    pageSize,
    setPageSize,
    keyword,
    setKeyword,
  };
}
