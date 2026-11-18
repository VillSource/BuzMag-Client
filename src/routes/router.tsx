import {
  createRootRoute,
  createRoute,
  createRouter,
  redirect,
} from '@tanstack/react-router';
import type { MenuItemDefinition, ModuleDefinition } from '@/core/api/contracts';
import { AppShell } from '@/core/components/shell/app-shell';
import { WorkspaceRoute } from '@/routes/workspace-route';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { buildAbility, isSubjectVisible } from '@/core/utils/permissions';
import {
  findMenuItem,
  flattenModules,
  normalizeWorkspaceSearch,
  parseMenuPath,
  type WorkspaceSearch,
} from '@/core/utils/nav-model';
import { RouteNotFound } from '@/routes/route-not-found';

interface LandingTarget {
  moduleId: string;
  menuId: string;
  search: WorkspaceSearch;
}

function buildLandingTarget(): LandingTarget | null {
  const { modules, user } = useShellConfigStore.getState();
  if (!modules) return null;
  const ability = buildAbility(user?.permissions ?? []);

  for (const module of flattenModules(modules)) {
    if (!isSubjectVisible(ability, user, module)) continue;
    for (const section of module.sections) {
      for (const item of section.items) {
        if (!isSubjectVisible(ability, user, item)) continue;
        const parsed = parseMenuPath(item.path);
        if (!parsed) continue;
        return {
          moduleId: module.id,
          menuId: item.id,
          search: { ...parsed.search, section: section.id },
        };
      }
    }
  }
  return null;
}

function findVisibleItem(module: ModuleDefinition): { item: MenuItemDefinition; sectionId: string; search: WorkspaceSearch } | null {
  const { user } = useShellConfigStore.getState();
  const ability = buildAbility(user?.permissions ?? []);

  for (const section of module.sections) {
    for (const item of section.items) {
      if (!isSubjectVisible(ability, user, item)) continue;
      const parsed = parseMenuPath(item.path);
      if (!parsed) continue;
      return { item, sectionId: section.id, search: { ...parsed.search, section: section.id } };
    }
  }
  return null;
}

const rootRoute = createRootRoute({
  component: AppShell,
  notFoundComponent: RouteNotFound,
});

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: () => {
    const target = buildLandingTarget();
    if (!target) return;
    throw redirect({
      to: '/$moduleId/$menuId',
      params: { moduleId: target.moduleId, menuId: target.menuId },
      search: target.search,
      replace: true,
    });
  },
  component: RouteNotFound,
});

const moduleRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '$moduleId',
  beforeLoad: ({ params }) => {
    const { modules, user } = useShellConfigStore.getState();
    if (!modules) return;
    const module = flattenModules(modules).find((entry) => entry.id === params.moduleId);
    if (!module) return;

    const ability = buildAbility(user?.permissions ?? []);
    if (!isSubjectVisible(ability, user, module)) return;

    const snapshot = useNavigationMemoryStore.getState().moduleMemoryMap[module.id];
    const remembered = snapshot ? parseMenuPath(snapshot.lastFullPath) : null;
    const rememberedItem = remembered ? findMenuItem(module, remembered.menuId) : null;
    const target =
      remembered && rememberedItem
        ? { item: rememberedItem, search: remembered.search }
        : findVisibleItem(module);

    if (target) {
      throw redirect({
        to: '/$moduleId/$menuId',
        params: { moduleId: module.id, menuId: target.item.id },
        search: target.search,
        replace: true,
      });
    }
  },
  component: RouteNotFound,
});

const workspaceRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '$moduleId/$menuId',
  validateSearch: (search: Record<string, unknown>): WorkspaceSearch => normalizeWorkspaceSearch(search),
  component: () => <WorkspaceRoute />,
});

function WorkflowEditorRouteView() {
  const { workflowId } = workflowsDefindationEditRoute.useParams();
  return <WorkspaceRoute pageKeyOverride="workflows:definition-editor" routeParams={{ workflowId }} />;
}

function WorkflowDefinitionsEditRouteView() {
  const { workflowId } = workflowsDefinitionsEditRoute.useParams();
  return <WorkspaceRoute pageKeyOverride="workflows:definition-editor" routeParams={{ workflowId }} />;
}

function WorkflowRunningDetailRouteView() {
  const { instanceId } = workflowsRunningDetailRoute.useParams();
  return <WorkspaceRoute routeParams={{ instanceId }} />;
}

function WorkflowInstantsDetailRouteView() {
  const { instanceId } = workflowsInstantsDetailRoute.useParams();
  return <WorkspaceRoute routeParams={{ instanceId }} />;
}

const workflowsDefindationEditRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'workflows/defindation/$workflowId/edit',
  validateSearch: (search: Record<string, unknown>): WorkspaceSearch => normalizeWorkspaceSearch(search),
  component: WorkflowEditorRouteView,
});

const workflowsDefinitionsEditRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'workflows/definitions/$workflowId/edit',
  validateSearch: (search: Record<string, unknown>): WorkspaceSearch => normalizeWorkspaceSearch(search),
  component: WorkflowDefinitionsEditRouteView,
});

const workflowsRunningDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'workflows/running/$instanceId',
  validateSearch: (search: Record<string, unknown>): WorkspaceSearch => normalizeWorkspaceSearch(search),
  component: WorkflowRunningDetailRouteView,
});

const workflowsInstantsDetailRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: 'workflows/instants/$instanceId',
  validateSearch: (search: Record<string, unknown>): WorkspaceSearch => normalizeWorkspaceSearch(search),
  component: WorkflowInstantsDetailRouteView,
});

const routeTree = rootRoute.addChildren([
  indexRoute,
  moduleRoute,
  workflowsDefindationEditRoute,
  workflowsDefinitionsEditRoute,
  workflowsRunningDetailRoute,
  workflowsInstantsDetailRoute,
  workspaceRoute,
]);

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  defaultPreloadStaleTime: 0,
  scrollRestoration: false,
});

declare module '@tanstack/react-router' {
  interface Register {
    router: typeof router;
  }
}
