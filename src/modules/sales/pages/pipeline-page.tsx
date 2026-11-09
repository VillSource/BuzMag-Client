import { useCallback, useMemo } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { ArrowUpRight, Plus, TrendingUp, Upload } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Tabs, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import {
  EmptyState,
  MetricCard,
  PageHeader,
  PageShell,
  Panel,
  ProgressBar,
  StatusPill,
} from '@/core/components/ui/page-kit';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { formatCurrency, initials } from '@/core/utils/format';
import type { WorkspaceSearch } from '@/core/utils/nav-model';
import type { WorkspacePageProps } from '@/core/registries/page-registry';

type StageId = 'lead' | 'qualified' | 'proposal' | 'negotiation' | 'won';

interface Deal {
  id: string;
  company: string;
  value: number;
  owner: string;
  stage: StageId;
  probability: number;
  health: 'On track' | 'At risk' | 'At risk';
  updated: string;
}

const STAGES: Array<{ id: StageId; title: string; accent: string }> = [
  { id: 'lead', title: 'Lead', accent: 'bg-info' },
  { id: 'qualified', title: 'Qualified', accent: 'bg-primary' },
  { id: 'proposal', title: 'Proposal', accent: 'bg-chart-2' },
  { id: 'negotiation', title: 'Negotiation', accent: 'bg-warning' },
  { id: 'won', title: 'Won', accent: 'bg-success' },
];

const DEALS: Deal[] = [
  { id: 'DL-1042', company: 'Siam Distribution', value: 1840000, owner: 'Sarah Jenkins', stage: 'negotiation', probability: 72, health: 'On track', updated: '2h ago' },
  { id: 'DL-1043', company: 'Orion Metals', value: 2460000, owner: 'Alex Morgan', stage: 'proposal', probability: 55, health: 'On track', updated: '4h ago' },
  { id: 'DL-1044', company: 'Aster Foods', value: 962000, owner: 'Pimchanok T.', stage: 'qualified', probability: 38, health: 'At risk', updated: '1d ago' },
  { id: 'DL-1045', company: 'Sahara Logistics', value: 4150000, owner: 'Alex Morgan', stage: 'negotiation', probability: 81, health: 'On track', updated: '3h ago' },
  { id: 'DL-1046', company: 'Northwind Retail', value: 734000, owner: 'Krit Anan', stage: 'lead', probability: 18, health: 'At risk', updated: '2d ago' },
  { id: 'DL-1047', company: 'Lotus Hospitality', value: 582000, owner: 'Sarah Jenkins', stage: 'won', probability: 100, health: 'On track', updated: '5d ago' },
  { id: 'DL-1048', company: 'Mekong Traders', value: 1275000, owner: 'Pimchanok T.', stage: 'won', probability: 100, health: 'On track', updated: '6d ago' },
  { id: 'DL-1049', company: 'Bangkok Fresh Co.', value: 1328000, owner: 'Krit Anan', stage: 'proposal', probability: 46, health: 'On track', updated: '6h ago' },
  { id: 'DL-1050', company: 'Indochina Freight', value: 890000, owner: 'Alex Morgan', stage: 'qualified', probability: 34, health: 'On track', updated: '1d ago' },
];

type PipelineTab = 'open' | 'won' | 'all';

export default function PipelinePage({ module, menu, search }: WorkspacePageProps) {
  const navigate = useNavigate();
  const language = useShellConfigStore((state) => state.language);

  const updateSearch = useCallback(
    (patch: Partial<WorkspaceSearch>) => {
      navigate({
        to: '/$moduleId/$menuId',
        params: { moduleId: module.id, menuId: menu.id },
        search: { ...search, ...patch },
        replace: true,
      });
    },
    [navigate, module.id, menu.id, search],
  );

  const tab = (search.tab ?? 'open') as PipelineTab;

  const deals = useMemo(
    () =>
      DEALS.filter((deal) => {
        if (tab === 'won') return deal.stage === 'won';
        if (tab === 'open') return deal.stage !== 'won';
        return true;
      }),
    [tab],
  );

  const stages = STAGES.filter((stage) => {
    if (tab === 'won') return stage.id === 'won';
    if (tab === 'open') return stage.id !== 'won';
    return true;
  });

  const openValue = DEALS.filter((deal) => deal.stage !== 'won').reduce((total, deal) => total + deal.value, 0);
  const weighted = DEALS.filter((deal) => deal.stage !== 'won').reduce(
    (total, deal) => total + (deal.value * deal.probability) / 100,
    0,
  );
  const wonValue = DEALS.filter((deal) => deal.stage === 'won').reduce((total, deal) => total + deal.value, 0);

  return (
    <PageShell>
      <PageHeader
        eyebrow={module.title + ' · ' + (search.section ?? 'pipeline')}
        title={menu.title}
        description="Tenant-scoped pipeline with stage totals, weighted forecast and risk flags. Stage filters deep-link via ?tab="
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal">
              {DEALS.filter((deal) => deal.stage !== 'won').length} open deals
            </Badge>
            <Badge variant="success" className="normal-case tracking-normal">
              {formatCurrency(wonValue, language, 'THB', true)} closed
            </Badge>
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => toast.info('CSV import opened')}>
              <Upload />
              Import
            </Button>
            <Button size="sm" onClick={() => toast.success('Deal draft created')}>
              <Plus />
              New deal
            </Button>
          </>
        }
      />

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <MetricCard label="Open pipeline" value={formatCurrency(openValue, language, 'THB', true)} delta={9.2} footnote="vs last month" icon="Target" tone="primary" trend={[20, 24, 23, 27, 30, 28, 33, 36]} />
        <MetricCard label="Weighted forecast" value={formatCurrency(weighted, language, 'THB', true)} delta={4.6} footnote="probability adjusted" icon="TrendingUp" tone="success" trend={[18, 20, 19, 22, 24, 23, 26, 28]} />
        <MetricCard label="Win rate" value="31.4%" delta={2.8} footnote="rolling 90 days" icon="PieChart" tone="info" trend={[26, 27, 28, 27, 29, 30, 30, 31]} />
        <MetricCard label="Avg. cycle" value="43 days" delta={-9.0} footnote="9 days faster" icon="Clock" tone="warning" trend={[52, 50, 49, 47, 46, 45, 44, 43]} />
      </div>

      <Panel
        title="Sales pipeline"
        description="Horizontally scrollable stage board — drag-free, keyboard accessible."
        actions={
          <Tabs value={tab} onValueChange={(value) => updateSearch({ tab: value })}>
            <TabsList className="h-8">
              <TabsTrigger value="open" className="px-2.5 text-[11px]">Open</TabsTrigger>
              <TabsTrigger value="won" className="px-2.5 text-[11px]">Won</TabsTrigger>
              <TabsTrigger value="all" className="px-2.5 text-[11px]">All</TabsTrigger>
            </TabsList>
          </Tabs>
        }
        bodyClassName="p-3"
      >
        {deals.length === 0 ? (
          <EmptyState icon="Target" title="No deals in this stage" body="Adjust the filter or create a new deal." />
        ) : (
          <div className="overflow-x-auto pb-1">
            <div className="flex gap-3" style={{ minWidth: stages.length * 248 }}>
              {stages.map((stage) => {
                const stageDeals = deals.filter((deal) => deal.stage === stage.id);
                const stageValue = stageDeals.reduce((total, deal) => total + deal.value, 0);
                return (
                  <div key={stage.id} className="flex min-w-[232px] flex-1 flex-col">
                    <div className="mb-2 flex items-center justify-between gap-2 px-1">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <span className={'size-2 shrink-0 rounded-full ' + stage.accent} />
                        <span className="truncate text-[11px] font-semibold text-foreground">{stage.title}</span>
                        <span className="rounded-full bg-muted px-1.5 text-[9px] font-medium tabular text-muted-foreground">
                          {stageDeals.length}
                        </span>
                      </div>
                      <span className="shrink-0 text-[9px] tabular text-muted-foreground">
                        {formatCurrency(stageValue, language, 'THB', true)}
                      </span>
                    </div>

                    <div className="flex flex-1 flex-col gap-2 rounded-lg bg-muted/25 p-1.5">
                      {stageDeals.length === 0 ? (
                        <div className="grid h-20 place-items-center rounded-md border border-dashed border-border/80 text-[10px] text-muted-foreground">
                          No deals
                        </div>
                      ) : (
                        stageDeals.map((deal) => (
                          <button
                            key={deal.id}
                            type="button"
                            onClick={() => toast.info('Deal drawer', { description: deal.company + ' · ' + deal.id })}
                            className="rounded-lg border border-border/70 bg-card p-2.5 text-left shadow-xs transition-shadow hover:shadow-soft"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="min-w-0">
                                <span className="block truncate text-[11px] font-semibold text-foreground">{deal.company}</span>
                                <span className="block text-[9px] text-muted-foreground">{deal.id} · {deal.updated}</span>
                              </span>
                              <span className="grid size-5 shrink-0 place-items-center rounded-full bg-primary/10 text-[8px] font-semibold text-primary">
                                {initials(deal.owner)}
                              </span>
                            </div>
                            <p className="mt-1.5 text-[13px] font-semibold tabular text-foreground">
                              {formatCurrency(deal.value, language, 'THB', true)}
                            </p>
                            <div className="mt-1.5 flex items-center gap-1.5">
                              <ProgressBar
                                value={deal.probability}
                                tone={deal.health === 'At risk' ? 'warning' : 'primary'}
                                className="h-1"
                              />
                              <span className="text-[9px] tabular text-muted-foreground">{deal.probability}%</span>
                            </div>
                            <div className="mt-1.5 flex items-center justify-between">
                              <StatusPill status={deal.health} />
                              <span className="text-[9px] text-muted-foreground">{deal.owner.split(' ')[0]}</span>
                            </div>
                          </button>
                        ))
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </Panel>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title="Why deals are at risk" description="Computed from activity recency and stage age.">
          <div className="space-y-2.5">
            {DEALS.filter((deal) => deal.health === 'At risk').map((deal) => (
              <div key={deal.id} className="flex items-center gap-3 rounded-lg border border-warning/25 bg-warning/5 p-2.5">
                <TrendingUp className="size-4 shrink-0 text-warning" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-[11px] font-medium text-foreground">{deal.company}</p>
                  <p className="text-[10px] text-muted-foreground">No activity for 5+ days · owner {deal.owner}</p>
                </div>
                <span className="text-[11px] font-semibold tabular text-foreground">{formatCurrency(deal.value, language, 'THB', true)}</span>
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Next best actions" description="Generated by the workspace copilot.">
          <ul className="space-y-2 text-[11px] text-muted-foreground">
            <li className="flex items-start gap-2">
              <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-primary" />
              Send the revised pricing sheet to Sahara Logistics — negotiation has been idle for 3 hours.
            </li>
            <li className="flex items-start gap-2">
              <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-primary" />
              Schedule a technical review with Orion Metals to unblock the proposal stage.
            </li>
            <li className="flex items-start gap-2">
              <ArrowUpRight className="mt-0.5 size-3.5 shrink-0 text-primary" />
              Re-engage Aster Foods; the champion changed roles last week.
            </li>
          </ul>
        </Panel>
      </div>
    </PageShell>
  );
}
