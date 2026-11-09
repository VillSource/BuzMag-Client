import { Copy, Layers, Lock, Route, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { EmptyState, InfoRow, PageHeader, PageShell, Panel } from '@/core/components/ui/page-kit';
import { useAppAbility } from '@/core/utils/ability-context';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { buildWorkspaceHref } from '@/core/utils/nav-model';
import { hasRegisteredPage } from '@/core/registries/page-registry';
import type { WorkspacePageProps } from '@/core/registries/page-registry';

/** Fallback view that renders the backend contract for any not-yet-built module menu. */
export function ContractViewPage({ module, menu, sectionId, search }: WorkspacePageProps) {
  const ability = useAppAbility();
  const user = useShellConfigStore((state) => state.user);
  const tenant = useShellConfigStore((state) => state.tenant);
  const language = useShellConfigStore((state) => state.language);
  const deepLink = buildWorkspaceHref(module.id, menu.id, { ...search, section: sectionId });
  const registered = hasRegisteredPage(module.id, menu.id);
  const permission = menu.requiredPermission ?? module.requiredPermission;

  const copy = () => {
    void navigator.clipboard
      .writeText(window.location.origin + deepLink)
      .then(() => toast.success('Deep link copied', { description: deepLink }));
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow={module.title + ' · ' + (sectionId ?? 'view')}
        title={menu.title}
        description={
          menu.description ??
          'This workspace view is resolved from the module contract. Its route, guard and search schema are already live.'
        }
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal">
              {tenant?.tenant.plan ?? 'Enterprise'}
            </Badge>
            <Badge variant="info" className="normal-case tracking-normal">
              Contract view
            </Badge>
            <span className="text-[11px] text-muted-foreground">
              {user?.name ?? 'User'} · {language === 'th' ? 'ภาษาไทย' : 'English'}
            </span>
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={copy}>
              <Copy />
              Copy deep link
            </Button>
          </>
        }
      />

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Route contract"
          description="Everything on this page is data — nothing about the menu is hardcoded in the shell."
        >
          <div className="grid gap-2.5 sm:grid-cols-2">
            {[
              { icon: Layers, label: 'Module', value: module.title + ' (' + module.code + ')' },
              { icon: Route, label: 'Canonical path', value: deepLink },
              { icon: Lock, label: 'Permission', value: permission ? permission.action + ' · ' + permission.subject : 'Authenticated user' },
              { icon: Sparkles, label: 'Feature flag', value: menu.featureFlag ?? module.featureFlag ?? 'none' },
            ].map((entry) => {
              const Icon = entry.icon;
              return (
                <div key={entry.label} className="rounded-lg border border-border/70 bg-muted/25 p-3">
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
                    <Icon className="size-3.5" />
                    {entry.label}
                  </div>
                  <p className="mt-1.5 break-all text-xs font-medium text-foreground">{entry.value}</p>
                </div>
              );
            })}
          </div>

          <div className="mt-3 rounded-lg border border-dashed border-border bg-muted/15">
            <EmptyState
              icon="Layers"
              title={registered ? 'Preparing view' : 'This domain view is a contract placeholder'}
              body={
                registered
                  ? 'The page bundle is loading.'
                  : 'The shell has resolved navigation, access and deep links for this menu. Add a page component under src/modules/' +
                    module.code +
                    '/pages to replace this placeholder.'
              }
              action={
                <Button size="sm" variant="outline" onClick={copy}>
                  <Copy />
                  Share this view
                </Button>
              }
            />
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="Access evaluation">
            <InfoRow label="Role rules" value={user ? String(user.permissions.length) + ' rules' : '—'} />
            <InfoRow
              label="Can open"
              value={
                permission ? (
                  ability.can(permission.action, permission.subject) ? (
                    <span className="text-success">allowed</span>
                  ) : (
                    <span className="text-destructive">denied</span>
                  )
                ) : (
                  <span className="text-success">allowed</span>
                )
              }
            />
            <InfoRow label="Feature flags" value={String(user?.featureFlags.length ?? 0)} />
            <InfoRow label="Impersonation" value={user?.impersonation ? user.impersonation.userName : 'inactive'} />
          </Panel>

          <Panel title="Search state" description="Deep-linkable component state lives in the query string.">
            <InfoRow label="section" value={search.section ?? sectionId} />
            <InfoRow label="tab" value={search.tab ?? '—'} />
            <InfoRow label="inspectId" value={search.inspectId ?? '—'} />
            <InfoRow label="q" value={search.q ?? '—'} />
            <InfoRow label="History mode" value="replace for views · push for drawers" />
          </Panel>

          <Panel title="Module widget">
            <InfoRow label="Registry key" value={module.widget?.registryKey ?? 'none configured'} />
            <InfoRow label="Mobile placement" value="More drawer" />
          </Panel>
        </div>
      </div>
    </PageShell>
  );
}
