import { useCallback, useEffect, useRef, useState } from 'react';
import { toast } from 'sonner';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import {
  clampGridPageSize,
  type OrgPaginationState,
} from '@/modules/organization/components/org-data-table';
import { useOrgScope, useOrgSearchNav } from '@/modules/organization/hooks/use-org-query';
import { useOrganizationStore } from '@/modules/organization/stores/use-organization-store';
import { buildWorkspaceHref, type WorkspaceSearch } from '@/core/utils/nav-model';

type PagedCount = number | string | bigint;

interface UseOrgModulePageOptions extends WorkspacePageProps {
  defaultPageSize?: number;
}

/**
 * Coordinates Organization module state (selected section, selected feature,
 * per-feature pagination in Zustand) with deep-linkable URL search state.
 */
export function useOrgModulePage({
  module,
  menu,
  sectionId,
  search,
  defaultPageSize = 15,
}: UseOrgModulePageOptions) {
  const scope = useOrgScope();
  const scopeKey = `${scope.tenantId ?? 'none'}:${scope.effectiveUserId}`;
  const updateSearch = useOrgSearchNav(module.id, menu.id, search);

  const activeSectionId = search.section ?? sectionId;
  const activeSection =
    module.sections.find((entry) => entry.id === activeSectionId) ??
    module.sections.find((entry) => entry.id === sectionId);
  const sectionTitle = activeSection?.title ?? activeSectionId;

  const deepLinkHref = buildWorkspaceHref(module.id, menu.id, {
    ...search,
    section: activeSectionId,
  });

  const syncRouteState = useOrganizationStore((state) => state.syncRouteState);
  const setFeaturePagination = useOrganizationStore((state) => state.setFeaturePagination);
  const storedScopeKey = useOrganizationStore((state) => state.activeScopeKey);
  const storedPagination = useOrganizationStore((state) =>
    state.activeScopeKey === scopeKey ? state.paginationByFeature[menu.id] : undefined,
  );
  const selectedSectionId = useOrganizationStore((state) =>
    state.activeScopeKey === scopeKey ? state.selectedSectionId : null,
  );
  const selectedFeatureId = useOrganizationStore((state) =>
    state.activeScopeKey === scopeKey ? state.selectedFeatureId : null,
  );
  const featureBySection = useOrganizationStore((state) =>
    state.activeScopeKey === scopeKey ? state.featureBySection : {},
  );

  useEffect(() => {
    syncRouteState({
      scopeKey,
      sectionId: activeSectionId,
      sectionTitle,
      featureId: menu.id,
      featureTitle: menu.title,
      fullPath: deepLinkHref,
      search,
    });
  }, [syncRouteState, scopeKey, activeSectionId, sectionTitle, menu.id, menu.title, deepLinkHref, search]);

  const pageNumber = storedPagination?.pageNumber ?? 1;
  const pageSize = clampGridPageSize(storedPagination?.pageSize ?? defaultPageSize);

  const setPageNumber = useCallback(
    (nextPage: number | ((prev: number) => number)) => {
      const current =
        useOrganizationStore.getState().activeScopeKey === scopeKey
          ? (useOrganizationStore.getState().paginationByFeature[menu.id]?.pageNumber ?? 1)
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

  // Sync URL `q` <-> local input state with a short debounce so typing stays crisp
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

  /** Maps a paged API response onto the DataGrid pagination contract. */
  const toGridPagination = useCallback(
    (
      data:
        | {
            pageNumber?: PagedCount;
            pageSize?: PagedCount;
            totalCount?: PagedCount;
            totalPages?: PagedCount;
          }
        | undefined,
    ): OrgPaginationState => ({
      pageNumber: Number(data?.pageNumber ?? pageNumber),
      pageSize: clampGridPageSize(Number(data?.pageSize ?? pageSize)),
      totalCount: Number(data?.totalCount ?? 0),
      totalPages: Number(data?.totalPages ?? 1),
      onPageChange: setPageNumber,
      onPageSizeChange: (nextSize) => {
        setPageSize(nextSize);
        setPageNumber(1);
      },
    }),
    [pageNumber, pageSize, setPageNumber, setPageSize],
  );

  return {
    scope,
    toGridPagination,
    scopeKey: storedScopeKey ?? scopeKey,
    activeSectionId,
    sectionTitle,
    eyebrow: `${module.title} · ${sectionTitle}`,
    selectedSectionId: selectedSectionId ?? activeSectionId,
    selectedFeatureId: selectedFeatureId ?? menu.id,
    featureBySection,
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
