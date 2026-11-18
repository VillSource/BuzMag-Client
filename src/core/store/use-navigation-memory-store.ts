import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export interface ModuleSavedSnapshot {
  selectedSectionId: string;
  selectedMenuId: string;
  /** Full in-app path including the search string, used to restore exact state. */
  lastFullPath: string;
}

interface NavigationMemoryState {
  activeModuleId: string | null;
  latestMobileModuleId: string | null;
  isSidebarCollapsed: boolean;
  studioSavedSidebarCollapsed: boolean | null;
  moduleMemoryMap: Record<string, ModuleSavedSnapshot>;
  recentModuleIds: string[];

  setActiveModule: (moduleId: string) => void;
  setLatestMobileModule: (moduleId: string | null) => void;
  rememberSelection: (moduleId: string, snapshot: ModuleSavedSnapshot) => void;
  getSnapshot: (moduleId: string) => ModuleSavedSnapshot | undefined;
  resetModuleMemory: (moduleId: string) => void;
  forgetAll: () => void;
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  enterStudioSidebarCollapse: () => void;
  restoreStudioSidebarCollapse: () => void;
}

export const useNavigationMemoryStore = create<NavigationMemoryState>()(
  persist(
    (set, get) => ({
      activeModuleId: null,
      latestMobileModuleId: null,
      isSidebarCollapsed: false,
      studioSavedSidebarCollapsed: null,
      moduleMemoryMap: {},
      recentModuleIds: [],

      setActiveModule: (moduleId) =>
        set((state) => ({
          activeModuleId: moduleId,
          recentModuleIds: [moduleId, ...state.recentModuleIds.filter((id) => id !== moduleId)].slice(0, 6),
        })),

      setLatestMobileModule: (moduleId) => set({ latestMobileModuleId: moduleId }),

      rememberSelection: (moduleId, snapshot) =>
        set((state) => ({
          moduleMemoryMap: { ...state.moduleMemoryMap, [moduleId]: snapshot },
        })),

      getSnapshot: (moduleId) => get().moduleMemoryMap[moduleId],

      resetModuleMemory: (moduleId) =>
        set((state) => {
          const next = { ...state.moduleMemoryMap };
          delete next[moduleId];
          return { moduleMemoryMap: next };
        }),

      forgetAll: () => set({ moduleMemoryMap: {}, activeModuleId: null }),

      toggleSidebar: () => set((state) => ({ isSidebarCollapsed: !state.isSidebarCollapsed })),
      setSidebarCollapsed: (collapsed) => set({ isSidebarCollapsed: collapsed }),
      enterStudioSidebarCollapse: () =>
        set((state) => ({
          studioSavedSidebarCollapsed:
            state.studioSavedSidebarCollapsed !== null
              ? state.studioSavedSidebarCollapsed
              : state.isSidebarCollapsed,
          isSidebarCollapsed: true,
        })),
      restoreStudioSidebarCollapse: () =>
        set((state) => {
          if (state.studioSavedSidebarCollapsed === null) return state;
          return {
            isSidebarCollapsed: state.studioSavedSidebarCollapsed,
            studioSavedSidebarCollapsed: null,
          };
        }),
    }),
    {
      name: 'buzmag.nav.prefs',
      version: 2,
      storage: createJSONStorage(() => localStorage),
      // Sidebar collapse survives reloads; per-module memory is intentionally RAM-only
      // so a hard refresh (F5) resets the VS Code memory exactly as specified.
      partialize: (state) => ({
        isSidebarCollapsed: state.isSidebarCollapsed,
        studioSavedSidebarCollapsed: state.studioSavedSidebarCollapsed,
      }),
    },
  ),
);
