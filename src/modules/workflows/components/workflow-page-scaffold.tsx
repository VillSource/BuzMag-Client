import type { ComponentType } from 'react';
import { CircleCheck, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { InfoRow, PageHeader, PageShell, Panel } from '@/core/components/ui/page-kit';
import { Skeleton } from '@/core/components/ui/skeleton';
import { buildWorkspaceHref, searchToQueryString } from '@/core/utils/nav-model';
import type { WorkspacePageProps } from '@/core/registries/page-registry';

/** Body presets shared by every Workflow scaffold page. */
export type WorkflowScaffoldBody = 'table' | 'list' | 'form' | 'timeline';

export interface WorkflowScaffoldPanel {
  title: string;
  description: string;
  body: WorkflowScaffoldBody;
}

export interface WorkflowPageScaffoldProps extends WorkspacePageProps {
  /** One or two sentences describing what this menu owns. */
  detail: string;
  /** Four KPI labels reserved for this page. */
  metrics: readonly string[];
  /** Reserved content regions, rendered with skeleton bodies. */
  panels: readonly WorkflowScaffoldPanel[];
  /** Capabilities this page will expose once the data layer lands. */
  scope: readonly string[];
}

const ROW_KEYS = ['a', 'b', 'c', 'd', 'e', 'f'] as const;

function TableBody() {
  return (
    <div className="space-y-2">
      <div className="flex items-center gap-3 px-1 pb-1">
        <Skeleton className="h-2.5 w-24" />
        <Skeleton className="hidden h-2.5 w-16 sm:block" />
        <Skeleton className="ml-auto h-2.5 w-12" />
      </div>
      {ROW_KEYS.map((key) => (
        <div key={key} className="flex items-center gap-3 rounded-lg border border-border/60 px-3 py-2.5">
          <Skeleton className="size-6 shrink-0 rounded-md" />
          <div className="flex min-w-0 flex-1 flex-col gap-1.5">
            <Skeleton className="h-2.5 w-2/5" />
            <Skeleton className="h-2 w-1/4" />
          </div>
          <Skeleton className="hidden h-2.5 w-14 sm:block" />
          <Skeleton className="h-5 w-14 rounded-full" />
        </div>
      ))}
    </div>
  );
}

function ListBody() {
  return (
    <div className="space-y-2.5">
      {ROW_KEYS.slice(0, 5).map((key) => (
        <div key={key} className="flex items-start gap-2.5 rounded-lg border border-border/60 p-2.5">
          <Skeleton className="mt-0.5 size-4 shrink-0 rounded-full" />
          <div className="flex-1 space-y-1.5">
            <Skeleton className="h-2.5 w-1/3" />
            <Skeleton className="h-2 w-2/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

function FormBody() {
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      {ROW_KEYS.map((key, index) => (
        <div key={key} className={index === 5 ? 'space-y-1.5 sm:col-span-2' : 'space-y-1.5'}>
          <Skeleton className="h-2 w-16" />
          <Skeleton className="h-8 w-full rounded-md" />
        </div>
      ))}
    </div>
  );
}

function TimelineBody() {
  return (
    <ol className="space-y-3">
      {ROW_KEYS.slice(0, 5).map((key, index) => (
        <li key={key} className="flex gap-3">
          <span className="flex flex-col items-center">
            <Skeleton className="size-3 rounded-full" />
            {index < 4 ? <span className="mt-1 h-8 w-px bg-border" /> : null}
          </span>
          <div className="flex-1 space-y-1.5 pt-0.5">
            <Skeleton className="h-2.5 w-28" />
            <Skeleton className="h-2 w-40" />
          </div>
        </li>
      ))}
    </ol>
  );
}

const BODIES: Record<WorkflowScaffoldBody, ComponentType> = {
  table: TableBody,
  list: ListBody,
  form: FormBody,
  timeline: TimelineBody,
};

function MetricSkeleton({ label }: { label: string }) {
  return (
    <div className="rounded-xl border border-border/80 bg-card p-4 shadow-soft">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
      <Skeleton className="mt-2.5 h-6 w-20" />
      <Skeleton className="mt-2.5 h-2 w-24" />
    </div>
  );
}

/**
 * Shared scaffold for the Workflow module menus. It renders the real page
 * header, route contract and reserved layout regions; the data layer, actions
 * and detail views are intentionally left to the module owner.
 */
export function WorkflowPageScaffold({
  module,
  menu,
  sectionId,
  search,
  detail,
  metrics,
  panels,
  scope,
}: WorkflowPageScaffoldProps) {
  const deepLink = buildWorkspaceHref(module.id, menu.id, search);
  const permission = menu.requiredPermission ?? module.requiredPermission;
  const queryString = searchToQueryString(search);
  const sectionTitle = module.sections.find((section) => section.id === sectionId)?.title ?? sectionId;

  const copyDeepLink = () => {
    void navigator.clipboard
      .writeText(window.location.origin + deepLink)
      .then(() => toast.success('Deep link copied', { description: deepLink }));
  };

  return (
    <PageShell>
      <PageHeader
        eyebrow={module.title + ' · ' + sectionTitle}
        title={menu.title}
        description={detail}
        meta={
          <>
            <Badge variant="info" className="normal-case tracking-normal">
              Scaffold
            </Badge>
            <Badge variant="outline" className="normal-case tracking-normal">
              {sectionTitle + ' section'}
            </Badge>
            <span className="text-[11px] text-muted-foreground">Route, guard and search are live</span>
          </>
        }
        actions={
          <Button variant="outline" size="sm" onClick={copyDeepLink}>
            <Copy />
            Copy deep link
          </Button>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {metrics.map((label) => (
          <MetricSkeleton key={label} label={label} />
        ))}
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          {panels.map((panel) => {
            const Body = BODIES[panel.body];
            return (
              <Panel
                key={panel.title}
                title={panel.title}
                description={panel.description}
                actions={
                  <Badge variant="outline" className="normal-case tracking-normal">
                    Skeleton
                  </Badge>
                }
              >
                <Body />
              </Panel>
            );
          })}
        </div>

        <div className="space-y-4">
          <Panel title="Page scope" description="What this menu is responsible for.">
            <ul className="space-y-2.5">
              {scope.map((entry) => (
                <li key={entry} className="flex items-start gap-2">
                  <CircleCheck className="mt-0.5 size-3.5 shrink-0 text-success" />
                  <span className="text-xs leading-relaxed text-muted-foreground">{entry}</span>
                </li>
              ))}
            </ul>
          </Panel>

          <Panel title="Route & state" description="Resolved from the module contract.">
            <InfoRow label="Module" value={module.title + ' (' + module.code + ')'} />
            <InfoRow label="Section" value={sectionId} />
            <InfoRow label="Canonical path" value={<span className="break-all">{deepLink}</span>} />
            <InfoRow
              label="Access"
              value={permission ? permission.action + ' · ' + permission.subject : 'Authenticated user'}
            />
            <InfoRow label="Feature flag" value={menu.featureFlag ?? module.featureFlag ?? 'none'} />
            <InfoRow label="Query state" value={queryString || '—'} />
          </Panel>
        </div>
      </div>
    </PageShell>
  );
}
