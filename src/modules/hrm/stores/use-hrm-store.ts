import { create } from 'zustand';

export type HrmFeatureKey = 'employees' | 'employments';

interface HrmFeatureViewState {
  pageNumber: number;
  pageSize: number;
}

const DEFAULT_FEATURE_STATE: HrmFeatureViewState = {
  pageNumber: 1,
  pageSize: 15,
};

interface HrmState {
  views: Record<HrmFeatureKey, HrmFeatureViewState>;
  setPageNumber: (feature: HrmFeatureKey, pageNumber: number) => void;
  setPageSize: (feature: HrmFeatureKey, pageSize: number) => void;
  resetFeatureView: (feature: HrmFeatureKey) => void;
}

/**
 * RAM-only Zustand store keeping pagination state per HRM feature page
 * for the active browser session.
 */
export const useHrmStore = create<HrmState>((set) => ({
  views: {
    employees: { ...DEFAULT_FEATURE_STATE },
    employments: { ...DEFAULT_FEATURE_STATE },
  },
  setPageNumber: (feature, pageNumber) =>
    set((state) => ({
      views: {
        ...state.views,
        [feature]: {
          ...state.views[feature],
          pageNumber: Math.max(1, pageNumber),
        },
      },
    })),
  setPageSize: (feature, pageSize) =>
    set((state) => ({
      views: {
        ...state.views,
        [feature]: {
          ...state.views[feature],
          pageSize,
          pageNumber: 1,
        },
      },
    })),
  resetFeatureView: (feature) =>
    set((state) => ({
      views: {
        ...state.views,
        [feature]: { ...DEFAULT_FEATURE_STATE },
      },
    })),
}));
