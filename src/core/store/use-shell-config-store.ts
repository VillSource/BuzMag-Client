import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import type {
  AppLanguage,
  ColorMode,
  DemoRole,
  DensityMode,
  ShellBootstrapPayload,
  SystemModulesResponse,
  TenantConfig,
  UserProfile,
} from '@/core/api/contracts';
import { DEFAULT_TENANT_ID } from '@/core/api/fixtures';
import { publishContextChange } from '@/core/utils/cross-tab-broadcast';

export type ShellStatus = 'idle' | 'authenticating' | 'loading' | 'ready' | 'error';

interface ShellConfigState {
  status: ShellStatus;
  error: string | null;

  language: AppLanguage;
  languageOverride: AppLanguage | null;
  tenantId: string;
  demoRole: DemoRole;
  impersonatedUserId: string | null;

  user: UserProfile | null;
  tenant: TenantConfig | null;
  modules: SystemModulesResponse | null;

  mode: ColorMode;
  density: DensityMode;
  modeOverride: ColorMode | null;
  densityOverride: DensityMode | null;

  setStatus: (status: ShellStatus) => void;
  setError: (error: string | null) => void;
  hydrateFromBackend: (payload: ShellBootstrapPayload) => void;

  setLanguage: (language: AppLanguage) => void;
  setTenant: (tenantId: string) => void;
  setDemoRole: (role: DemoRole) => void;
  setImpersonation: (userId: string | null) => void;
  applyRemoteContext: (context: { tenantId: string; impersonatedUserId: string | null }) => void;

  setMode: (mode: ColorMode) => void;
  setDensity: (density: DensityMode) => void;
  resolvePreferences: () => void;

  resetSession: () => void;
}

export const useShellConfigStore = create<ShellConfigState>()(
  persist(
    (set, get) => ({
      status: 'idle',
      error: null,

      language: 'en',
      languageOverride: null,
      tenantId: DEFAULT_TENANT_ID,
      demoRole: 'admin',
      impersonatedUserId: null,

      user: null,
      tenant: null,
      modules: null,

      mode: 'light',
      density: 'normal',
      modeOverride: null,
      densityOverride: null,

      setStatus: (status) => set({ status }),
      setError: (error) => set({ error, status: error ? 'error' : get().status }),

      hydrateFromBackend: (payload) => {
        const state = get();
        const user = payload.user;
        const tenant = payload.tenant;

        const mode = state.modeOverride ?? user.preferredMode ?? tenant.mode;
        const density = state.densityOverride ?? user.preferredDensity ?? tenant.density;
        const language = state.languageOverride ?? user.language ?? tenant.defaultLanguage;

        set({
          user,
          tenant,
          modules: payload.modules,
          tenantId: tenant.tenant.id,
          impersonatedUserId: user.impersonation?.userId ?? null,
          language,
          mode,
          density,
          status: 'ready',
          error: null,
        });
      },

      setLanguage: (language) => {
        set({ language, languageOverride: language });
      },

      setTenant: (tenantId) => {
        if (tenantId === get().tenantId) return;
        set({ tenantId });
        publishContextChange({ tenantId, impersonatedUserId: get().impersonatedUserId });
      },

      setDemoRole: (role) => set({ demoRole: role }),

      setImpersonation: (userId) => {
        set({ impersonatedUserId: userId });
        publishContextChange({ tenantId: get().tenantId, impersonatedUserId: userId });
      },

      applyRemoteContext: (context) => {
        set({ tenantId: context.tenantId, impersonatedUserId: context.impersonatedUserId });
      },

      setMode: (mode) => set({ mode, modeOverride: mode }),
      setDensity: (density) => set({ density, densityOverride: density }),

      // Recomputes the effective three-tier preference set. Called after persist
      // rehydration so a stored override always wins over the tenant default,
      // regardless of whether it arrived before or after bootstrap hydration.
      resolvePreferences: () => {
        const state = get();
        set({
          mode: state.modeOverride ?? state.user?.preferredMode ?? state.tenant?.mode ?? state.mode,
          density:
            state.densityOverride ?? state.user?.preferredDensity ?? state.tenant?.density ?? state.density,
          language:
            state.languageOverride ??
            state.user?.language ??
            state.tenant?.defaultLanguage ??
            state.language,
        });
      },

      resetSession: () =>
        set({
          status: 'idle',
          error: null,
          user: null,
          tenant: null,
          modules: null,
          impersonatedUserId: null,
        }),
    }),
    {
      name: 'buzmag.shell.prefs',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({
        tenantId: state.tenantId,
        languageOverride: state.languageOverride,
        modeOverride: state.modeOverride,
        densityOverride: state.densityOverride,
      }),
      onRehydrateStorage: () => (state) => {
        state?.resolvePreferences();
      },
    },
  ),
);

export const selectShellReady = (state: ShellConfigState): boolean =>
  state.status === 'ready' && Boolean(state.modules);
