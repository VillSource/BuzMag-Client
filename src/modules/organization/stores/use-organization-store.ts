import { create } from 'zustand';
import type { WorkspaceSearch } from '@/core/utils/nav-model';

export interface OrgFeaturePagination {
  pageNumber: number;
  pageSize: number;
}

interface SyncRoutePayload {
  scopeKey: string;
  sectionId: string;
  sectionTitle: string;
  featureId: string;
  featureTitle: string;
  fullPath: string;
  search: WorkspaceSearch;
}

interface OrganizationModuleState {
  activeScopeKey: string | null;
  selectedModuleId: string;
  selectedSectionId: string | null;
  selectedSectionTitle: string | null;
  selectedFeatureId: string | null;
  selectedFeatureTitle: string | null;
  featureBySection: Record<string, string>;
  searchByFeature: Record<string, WorkspaceSearch>;
  paginationByFeature: Record<string, OrgFeaturePagination>;
  lastFullPath: string | null;

  syncRouteState: (payload: SyncRoutePayload) => void;
  setFeaturePagination: (
    scopeKey: string,
    featureId: string,
    patch: Partial<OrgFeaturePagination>,
    defaultPageSize?: number,
  ) => void;
  reset: () => void;
}

const INITIAL_STATE = {
  activeScopeKey: null as string | null,
  selectedModuleId: 'organization',
  selectedSectionId: null as string | null,
  selectedSectionTitle: null as string | null,
  selectedFeatureId: null as string | null,
  selectedFeatureTitle: null as string | null,
  featureBySection: {} as Record<string, string>,
  searchByFeature: {} as Record<string, WorkspaceSearch>,
  paginationByFeature: {} as Record<string, OrgFeaturePagination>,
  lastFullPath: null as string | null,
};

/**
 * RAM-only Zustand store for the Organization module.
 * Tracks the active section, active feature, last feature per section,
 * per-feature view search filters, and page preferences within the active tenant/user scope.
 */
export const useOrganizationStore = create<OrganizationModuleState>()((set, get) => ({
  ...INITIAL_STATE,

  syncRouteState: (payload) => {
    const state = get();
    const isSameScope = state.activeScopeKey === payload.scopeKey;
    const baseFeatureBySection = isSameScope ? state.featureBySection : {};
    const baseSearchByFeature = isSameScope ? state.searchByFeature : {};
    const basePaginationByFeature = isSameScope ? state.paginationByFeature : {};

    if (
      isSameScope &&
      state.selectedSectionId === payload.sectionId &&
      state.selectedSectionTitle === payload.sectionTitle &&
      state.selectedFeatureId === payload.featureId &&
      state.selectedFeatureTitle === payload.featureTitle &&
      state.lastFullPath === payload.fullPath
    ) {
      return;
    }

    set({
      activeScopeKey: payload.scopeKey,
      selectedModuleId: 'organization',
      selectedSectionId: payload.sectionId,
      selectedSectionTitle: payload.sectionTitle,
      selectedFeatureId: payload.featureId,
      selectedFeatureTitle: payload.featureTitle,
      featureBySection: {
        ...baseFeatureBySection,
        [payload.sectionId]: payload.featureId,
      },
      searchByFeature: {
        ...baseSearchByFeature,
        [payload.featureId]: payload.search,
      },
      paginationByFeature: basePaginationByFeature,
      lastFullPath: payload.fullPath,
    });
  },

  setFeaturePagination: (scopeKey, featureId, patch, defaultPageSize = 15) => {
    const state = get();
    const isSameScope = state.activeScopeKey === scopeKey;
    const basePagination = isSameScope ? state.paginationByFeature : {};
    const current = basePagination[featureId] ?? {
      pageNumber: 1,
      pageSize: defaultPageSize,
    };
    const next: OrgFeaturePagination = {
      pageNumber: patch.pageNumber ?? current.pageNumber,
      pageSize: patch.pageSize ?? current.pageSize,
    };
    if (
      isSameScope &&
      current.pageNumber === next.pageNumber &&
      current.pageSize === next.pageSize
    ) {
      return;
    }
    set({
      activeScopeKey: scopeKey,
      paginationByFeature: {
        ...basePagination,
        [featureId]: next,
      },
    });
  },

  reset: () => set(INITIAL_STATE),
}));
