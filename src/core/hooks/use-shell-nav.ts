import { useCallback } from 'react';
import { useNavigate } from '@tanstack/react-router';
import type { MenuItemDefinition, MenuSectionDefinition, ModuleDefinition } from '@/core/api/contracts';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useAppAbility } from '@/core/utils/ability-context';
import {
  buildWorkspaceHref,
  findMenuItem,
  parseMenuPath,
  parseWorkspacePath,
  type WorkspaceSearch,
} from '@/core/utils/nav-model';
import { isMobileDockOverflowModule, type AppAbility } from '@/core/utils/permissions';

interface NavigateOptions {
  replace?: boolean;
}

interface ResolvedTarget {
  menuId: string;
  sectionId: string;
  search: WorkspaceSearch;
}

function defaultTarget(module: ModuleDefinition): ResolvedTarget | null {
  const parsed = parseMenuPath(module.defaultPath);
  if (!parsed) return null;
  const section = module.sections.find((entry) => entry.items.some((item) => item.id === parsed.menuId));
  const sectionId = section?.id ?? module.sections[0]?.id ?? 'default';
  return {
    menuId: parsed.menuId,
    sectionId,
    search: { ...parsed.search, section: parsed.search.section ?? sectionId },
  };
}

export function recordModuleNavigationVisit(input: {
  moduleId: string;
  sectionId: string;
  menuId: string;
  fullPath: string;
  ability: AppAbility;
}): void {
  const { modules, user } = useShellConfigStore.getState();
  const nav = useNavigationMemoryStore.getState();
  nav.setActiveModule(input.moduleId);
  if (isMobileDockOverflowModule(modules, input.moduleId, input.ability, user)) {
    nav.setLatestMobileModule(input.moduleId);
  }
  nav.rememberSelection(input.moduleId, {
    selectedSectionId: input.sectionId,
    selectedMenuId: input.menuId,
    lastFullPath: input.fullPath,
  });
}

/**
 * The only place the shell mutates navigation. View switches use replace:true so
 * the browser Back button never replays individual tab or menu clicks.
 */
export function useShellNav() {
  const navigate = useNavigate();
  const ability = useAppAbility();

  const goToMenu = useCallback(
    (moduleId: string, menuId: string, search: WorkspaceSearch, options?: NavigateOptions) => {
      navigate({
        to: '/$moduleId/$menuId',
        params: { moduleId, menuId },
        search,
        replace: options?.replace ?? true,
      });
    },
    [navigate],
  );

  const openModule = useCallback(
    (module: ModuleDefinition, options?: NavigateOptions) => {
      const modules = useShellConfigStore.getState().modules;
      const liveModule = module.id
        ? (modules ? [...modules.primary, ...modules.pinned, ...modules.more].find((entry) => entry.id === module.id) : null) ?? module
        : module;

      const snapshot = useNavigationMemoryStore.getState().moduleMemoryMap[liveModule.id];
      const remembered = snapshot ? parseMenuPath(snapshot.lastFullPath) : null;
      const rememberedTarget: ResolvedTarget | null =
        remembered && findMenuItem(liveModule, remembered.menuId)
          ? {
              menuId: remembered.menuId,
              sectionId: snapshot?.selectedSectionId ?? 'default',
              search: remembered.search,
            }
          : null;

      const target = rememberedTarget ?? defaultTarget(liveModule);
      if (!target) return;

      recordModuleNavigationVisit({
        moduleId: liveModule.id,
        sectionId: target.sectionId,
        menuId: target.menuId,
        fullPath: buildWorkspaceHref(liveModule.id, target.menuId, target.search),
        ability,
      });

      goToMenu(liveModule.id, target.menuId, target.search, options ?? { replace: true });
    },
    [ability, goToMenu],
  );

  const openModuleById = useCallback(
    (moduleId: string, options?: NavigateOptions) => {
      const modules = useShellConfigStore.getState().modules;
      if (!modules) return;
      const module = [...modules.primary, ...modules.pinned, ...modules.more].find((entry) => entry.id === moduleId);
      if (module) openModule(module, options);
    },
    [openModule],
  );

  const openMenuItem = useCallback(
    (module: ModuleDefinition, section: MenuSectionDefinition, item: MenuItemDefinition) => {
      const parsed = parseMenuPath(item.path);
      if (!parsed) return;
      const search: WorkspaceSearch = { ...parsed.search, section: section.id };
      recordModuleNavigationVisit({
        moduleId: module.id,
        sectionId: section.id,
        menuId: item.id,
        fullPath: buildWorkspaceHref(module.id, item.id, search),
        ability,
      });
      goToMenu(module.id, item.id, search, { replace: true });
    },
    [ability, goToMenu],
  );

  const goToHref = useCallback(
    (href: string, options?: NavigateOptions) => {
      const parsed = parseMenuPath(href);
      if (!parsed) return;
      goToMenu(parsed.moduleId, parsed.menuId, parsed.search, options);
    },
    [goToMenu],
  );

  const resetModuleMemory = useCallback((moduleId: string) => {
    useNavigationMemoryStore.getState().resetModuleMemory(moduleId);
  }, []);

  return { goToMenu, openModule, openModuleById, openMenuItem, goToHref, resetModuleMemory };
}

export function currentHref(): { path: string } {
  if (typeof window === 'undefined') return { path: '/' };
  const { pathname, search } = window.location;
  return { path: pathname + search };
}

export function splitCurrentPath(): { moduleId: string | null; menuId: string | null } {
  if (typeof window === 'undefined') return { moduleId: null, menuId: null };
  const parsed = parseWorkspacePath(window.location.pathname);
  return { moduleId: parsed?.moduleId ?? null, menuId: parsed?.menuId ?? null };
}
