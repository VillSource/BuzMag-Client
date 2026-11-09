import { useMemo } from 'react';
import { useRouterState } from '@tanstack/react-router';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import {
  findMenuItem,
  findModule,
  findSectionForMenu,
  normalizeWorkspaceSearch,
  parseWorkspacePath,
} from '@/core/utils/nav-model';

/** Single read-model for "where am I?" used by the rail, sidebar, top bar and routes. */
export function useActiveWorkspace() {
  const modules = useShellConfigStore((state) => state.modules);
  const location = useRouterState({ select: (state) => state.location });

  return useMemo(() => {
    const parsed = parseWorkspacePath(location.pathname);
    const module = findModule(modules, parsed?.moduleId ?? null);
    const menu = findMenuItem(module, parsed?.menuId ?? null);
    const section = findSectionForMenu(module, parsed?.menuId ?? null);
    const search = normalizeWorkspaceSearch(location.search as Record<string, unknown>);

    return {
      moduleId: parsed?.moduleId ?? null,
      menuId: parsed?.menuId ?? null,
      module,
      menu,
      section,
      search,
      pathname: location.pathname,
      searchStr: location.searchStr,
    };
  }, [modules, location]);
}
