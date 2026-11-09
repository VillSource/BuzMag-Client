import { useMemo } from 'react';
import { useHotkeys } from 'react-hotkeys-hook';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useUiStore } from '@/core/store/use-ui-store';
import { flattenModules } from '@/core/utils/nav-model';
import { useShellNav } from '@/core/hooks/use-shell-nav';

export function useShellShortcuts() {
  const openCommand = useUiStore((state) => state.openCommand);
  const setShortcutsOpen = useUiStore((state) => state.setShortcutsOpen);
  const toggleSidebar = useNavigationMemoryStore((state) => state.toggleSidebar);
  const modules = useShellConfigStore((state) => state.modules);
  const { openModule } = useShellNav();

  const byShortcut = useMemo(() => {
    const map = new Map<string, ReturnType<typeof flattenModules>[number]>();
    for (const module of flattenModules(modules)) {
      if (module.shortcut) map.set(module.shortcut.toLowerCase(), module);
    }
    return map;
  }, [modules]);

  useHotkeys(
    'mod+k',
    (event) => {
      event.preventDefault();
      openCommand();
    },
    { preventDefault: true, enableOnFormTags: true },
  );

  useHotkeys(
    'mod+b',
    (event) => {
      event.preventDefault();
      toggleSidebar();
    },
    { preventDefault: true, enableOnFormTags: true },
  );

  useHotkeys(
    'shift+?',
    () => setShortcutsOpen(true),
    { preventDefault: true, enableOnFormTags: false },
  );

  useHotkeys(
    'alt+1,alt+2,alt+3,alt+4,alt+5,alt+6,alt+7,alt+8,alt+9',
    (event) => {
      const combo = 'alt+' + event.key;
      const module = byShortcut.get(combo);
      if (!module) return;
      event.preventDefault();
      openModule(module);
    },
    { preventDefault: true, enableOnFormTags: true, splitKey: '+' },
  );
}
