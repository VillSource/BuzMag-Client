import { useEffect } from 'react';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { applyThemeAndDensityToDOM, subscribeToSystemAppearance } from '@/core/utils/theme-density-engine';
import { applyLanguage } from '@/core/utils/i18n';

/** Keeps <html> (theme class, density, CSS vars, lang) in sync with the shell store. */
export function useThemeSync() {
  const mode = useShellConfigStore((state) => state.mode);
  const density = useShellConfigStore((state) => state.density);
  const tenant = useShellConfigStore((state) => state.tenant);
  const user = useShellConfigStore((state) => state.user);
  const language = useShellConfigStore((state) => state.language);

  useEffect(() => {
    applyThemeAndDensityToDOM({
      tenantTheme: tenant?.theme,
      personalTheme: user?.personalTheme,
      mode,
      density,
    });
  }, [tenant, user, mode, density]);

  useEffect(() => {
    if (mode !== 'system') return;
    return subscribeToSystemAppearance(() => {
      const state = useShellConfigStore.getState();
      applyThemeAndDensityToDOM({
        tenantTheme: state.tenant?.theme,
        personalTheme: state.user?.personalTheme,
        mode: state.mode,
        density: state.density,
      });
    });
  }, [mode]);

  useEffect(() => {
    applyLanguage(language);
  }, [language]);
}
