import { create } from 'zustand';
import type { WorkspaceSearch } from '@/core/utils/nav-model';

export interface WorkflowFeaturePagination {
  pageNumber: number;
  pageSize: number;
}

interface SyncWorkflowRoutePayload {
  scopeKey: string;
  sectionId: string;
  featureId: string;
  fullPath: string;
  search: WorkspaceSearch;
}

interface WorkflowsModuleState {
  activeScopeKey: string | null;
  selectedSectionId: string | null;
  selectedFeatureId: string | null;
  paginationByFeature: Record<string, WorkflowFeaturePagination>;
  searchByFeature: Record<string, WorkspaceSearch>;
  lastFullPath: string | null;

  syncRouteState: (payload: SyncWorkflowRoutePayload) => void;
  setFeaturePagination: (
    scopeKey: string,
    featureId: string,
    patch: Partial<WorkflowFeaturePagination>,
    defaultPageSize?: number,
  ) => void;
  reset: () => void;
}

const INITIAL_STATE = {
  activeScopeKey: null as string | null,
  selectedSectionId: null as string | null,
  selectedFeatureId: null as string | null,
  paginationByFeature: {} as Record<string, WorkflowFeaturePagination>,
  searchByFeature: {} as Record<string, WorkspaceSearch>,
  lastFullPath: null as string | null,
};

/** RAM-only store for Workflows pagination and active scope tracking. */
export const useWorkflowsStore = create<WorkflowsModuleState>()((set, get) => ({
  ...INITIAL_STATE,

  syncRouteState: (payload) => {
    const state = get();
    const isSameScope = state.activeScopeKey === payload.scopeKey;
    const basePagination = isSameScope ? state.paginationByFeature : {};
    const baseSearch = isSameScope ? state.searchByFeature : {};

    if (
      isSameScope &&
      state.selectedSectionId === payload.sectionId &&
      state.selectedFeatureId === payload.featureId &&
      state.lastFullPath === payload.fullPath
    ) {
      return;
    }

    set({
      activeScopeKey: payload.scopeKey,
      selectedSectionId: payload.sectionId,
      selectedFeatureId: payload.featureId,
      paginationByFeature: basePagination,
      searchByFeature: { ...baseSearch, [payload.featureId]: payload.search },
      lastFullPath: payload.fullPath,
    });
  },

  setFeaturePagination: (scopeKey, featureId, patch, defaultPageSize = 15) => {
    const state = get();
    const isSameScope = state.activeScopeKey === scopeKey;
    const basePagination = isSameScope ? state.paginationByFeature : {};
    const current = basePagination[featureId] ?? { pageNumber: 1, pageSize: defaultPageSize };
    const next: WorkflowFeaturePagination = {
      pageNumber: patch.pageNumber ?? current.pageNumber,
      pageSize: patch.pageSize ?? current.pageSize,
    };

    if (isSameScope && current.pageNumber === next.pageNumber && current.pageSize === next.pageSize) {
      return;
    }

    set({
      activeScopeKey: scopeKey,
      paginationByFeature: { ...basePagination, [featureId]: next },
    });
  },

  reset: () => set(INITIAL_STATE),
}));
