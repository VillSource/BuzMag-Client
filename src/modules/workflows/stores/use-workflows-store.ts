import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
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

  // Studio & list layout preferences (persisted)
  studioLeftPanelOpen: boolean;
  studioRightPanelOpen: boolean;
  showListStats: boolean;

  syncRouteState: (payload: SyncWorkflowRoutePayload) => void;
  setFeaturePagination: (
    scopeKey: string,
    featureId: string,
    patch: Partial<WorkflowFeaturePagination>,
    defaultPageSize?: number,
  ) => void;
  toggleStudioLeftPanel: () => void;
  toggleStudioRightPanel: () => void;
  toggleListStats: () => void;
  setStudioLeftPanelOpen: (open: boolean) => void;
  setStudioRightPanelOpen: (open: boolean) => void;
  reset: () => void;
}

const INITIAL_RAM_STATE = {
  activeScopeKey: null as string | null,
  selectedSectionId: null as string | null,
  selectedFeatureId: null as string | null,
  paginationByFeature: {} as Record<string, WorkflowFeaturePagination>,
  searchByFeature: {} as Record<string, WorkspaceSearch>,
  lastFullPath: null as string | null,
};

/**
 * Workflows module store.
 * Pagination/search memory is RAM-only; only Studio side-panel open/closed
 * layout preferences persist across sessions.
 */
export const useWorkflowsStore = create<WorkflowsModuleState>()(
  persist(
    (set, get) => ({
      ...INITIAL_RAM_STATE,
      studioLeftPanelOpen: true,
      studioRightPanelOpen: true,
      showListStats: true,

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

      toggleStudioLeftPanel: () =>
        set((state) => ({ studioLeftPanelOpen: !state.studioLeftPanelOpen })),
      toggleStudioRightPanel: () =>
        set((state) => ({ studioRightPanelOpen: !state.studioRightPanelOpen })),
      toggleListStats: () =>
        set((state) => ({ showListStats: !state.showListStats })),
      setStudioLeftPanelOpen: (open) => set({ studioLeftPanelOpen: open }),
      setStudioRightPanelOpen: (open) => set({ studioRightPanelOpen: open }),

      reset: () => set(INITIAL_RAM_STATE),
    }),
    {
      name: 'buzmag.workflows.prefs',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        studioLeftPanelOpen: state.studioLeftPanelOpen,
        studioRightPanelOpen: state.studioRightPanelOpen,
        showListStats: state.showListStats,
      }),
    },
  ),
);
