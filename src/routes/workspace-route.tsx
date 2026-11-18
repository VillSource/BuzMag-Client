import { Suspense, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import { ArrowLeft } from 'lucide-react';
import { Button } from '@/core/components/ui/button';
import { Skeleton } from '@/core/components/ui/skeleton';
import { EmptyState, PageShell } from '@/core/components/ui/page-kit';
import { AccessGuard } from '@/core/components/guards/access-guard';
import { resolveWorkspacePage } from '@/core/registries/page-registry';
import { useActiveWorkspace } from '@/core/hooks/use-active-workspace';
import { useShellNav } from '@/core/hooks/use-shell-nav';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { flattenModules, moduleGroup } from '@/core/utils/nav-model';

function PageSkeleton() {
  return (
    <PageShell>
      <div className="space-y-2">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-3 w-96 max-w-full" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-32 rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 rounded-xl" />
    </PageShell>
  );
}

function WorkspaceNotFound({ moduleId, menuId }: { moduleId: string | null; menuId: string | null }) {
  const { t } = useTranslation();
  const modules = useShellConfigStore((state) => state.modules);
  const { openModule } = useShellNav();
  const fallback = flattenModules(modules)[0];

  return (
    <PageShell>
      <EmptyState
        icon="TriangleAlert"
        title={t('shell.notFoundTitle')}
        body={
          t('shell.notFoundBody') +
          (moduleId ? ' (' + moduleId + (menuId ? '/' + menuId : '') + ')' : '')
        }
        action={
          fallback ? (
            <Button size="sm" onClick={() => openModule(fallback)}>
              <ArrowLeft />
              {t('shell.backToWorkspace')}
            </Button>
          ) : null
        }
      />
    </PageShell>
  );
}

export interface WorkspaceRouteProps {
  pageKeyOverride?: string;
  routeParams?: Record<string, string>;
}

export function WorkspaceRoute({ pageKeyOverride, routeParams }: WorkspaceRouteProps = {}) {
  const { module, menu, section, search, moduleId, menuId, pathname, searchStr } = useActiveWorkspace();
  const modules = useShellConfigStore((state) => state.modules);

  useEffect(() => {
    if (!module || !menu || !section) return;
    const nav = useNavigationMemoryStore.getState();
    nav.setActiveModule(module.id);
    if (moduleGroup(useShellConfigStore.getState().modules, module.id) !== 'primary') {
      nav.setLatestMobileModule(module.id);
    }
    nav.rememberSelection(module.id, {
      selectedSectionId: section.id,
      selectedMenuId: menu.id,
      lastFullPath: pathname + (searchStr ?? ''),
    });
  }, [module, menu, section, pathname, searchStr]);

  useEffect(() => {
    document.title = menu && module ? menu.title + ' · ' + module.title + ' | BuzMag' : 'BuzMag Workspace';
    return () => {
      document.title = 'BuzMag Workspace';
    };
  }, [module, menu]);

  if (!modules) return <PageSkeleton />;
  if (!module || !menu) {
    return <WorkspaceNotFound moduleId={moduleId} menuId={menuId} />;
  }

  const [overrideModuleId, overrideMenuId] = pageKeyOverride ? pageKeyOverride.split(':') : [module.id, menu.id];
  const Page = resolveWorkspacePage(overrideModuleId || module.id, overrideMenuId || menu.id);
  const guard = menu.requiredPermission ?? module.requiredPermission;
  const flag = menu.featureFlag ?? module.featureFlag;

  return (
    <AccessGuard action={guard?.action} subject={guard?.subject} featureFlag={flag}>
      <Suspense fallback={<PageSkeleton />}>
        <Page
          module={module}
          menu={menu}
          sectionId={section?.id ?? 'default'}
          search={search}
          routeParams={routeParams}
        />
      </Suspense>
    </AccessGuard>
  );
}

export { PageSkeleton };
