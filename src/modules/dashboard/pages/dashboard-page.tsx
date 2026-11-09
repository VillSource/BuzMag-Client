import { useId, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { ArrowUpRight, CalendarDays, Download, Sparkles } from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  InfoRow,
  MetricCard,
  PageHeader,
  PageShell,
  Panel,
  ProgressBar,
  StatusPill,
} from '@/core/components/ui/page-kit';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { hasFeature } from '@/core/utils/permissions';
import { formatCurrency } from '@/core/utils/format';
import { buildChartGeometry } from '@/core/utils/chart-geometry';
import { cn } from '@/core/utils/cn';
import type { WorkspacePageProps } from '@/core/registries/page-registry';

const CASH_ACTUAL = [310, 342, 328, 390, 372, 438, 415, 462, 448, 512, 496, 548];
const CASH_PRIOR = [268, 282, 305, 298, 332, 318, 356, 344, 372, 366, 402, 394];
const WEEKS = ['W1', 'W2', 'W3', 'W4', 'W5', 'W6', 'W7', 'W8', 'W9', 'W10', 'W11', 'W12'];

const AGING = [
  { label: 'Current', amount: 684000, percent: 54, tone: 'success' as const },
  { label: '1–30 days', amount: 318000, percent: 25, tone: 'primary' as const },
  { label: '31–60 days', amount: 146000, percent: 12, tone: 'warning' as const },
  { label: '61–90 days', amount: 62000, percent: 5, tone: 'warning' as const },
  { label: '90+ days', amount: 48000, percent: 4, tone: 'destructive' as const },
];

const ACTIVITY = [
  { id: 'a1', title: 'Invoice INV-2026-0152 approved', meta: 'Finance · 12 min ago', tone: 'success' as const },
  { id: 'a2', title: 'PO-2026-0338 sent to Siam Logistics', meta: 'Procurement · 48 min ago', tone: 'info' as const },
  { id: 'a3', title: 'Warehouse Jakarta crossed 82% capacity', meta: 'Inventory · 1 hr ago', tone: 'warning' as const },
  { id: 'a4', title: 'Payroll run FY2026-P10 posted', meta: 'People · 3 hrs ago', tone: 'success' as const },
  { id: 'a5', title: 'Northwind Retail invited 2 new controllers', meta: 'Admin · 5 hrs ago', tone: 'info' as const },
];

const INITIAL_TASKS = [
  { id: 't1', label: 'Approve 3 vendor bills before Friday close', done: false },
  { id: 't2', label: 'Review AR aging export with Sarah', done: false },
  { id: 't3', label: 'Sign off Q4 inventory reorder plan', done: true },
  { id: 't4', label: 'Publish updated expense policy', done: false },
];

function CashflowChart() {
  const gradientId = useId();
  const width = 640;
  const height = 190;
  const actual = buildChartGeometry(CASH_ACTUAL, width, height, 10);
  const prior = buildChartGeometry(CASH_PRIOR, width, height, 10);

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-2xl font-semibold tracking-tight tabular text-foreground">
            {formatCurrency(5480000, 'en', 'THB', true)}
          </p>
          <p className="text-[11px] text-muted-foreground">Net cash position · last 12 weeks</p>
        </div>
        <div className="flex items-center gap-3 text-[10px] text-muted-foreground">
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-primary" /> This quarter
          </span>
          <span className="flex items-center gap-1.5">
            <span className="size-2 rounded-full bg-muted-foreground/40" /> Prior quarter
          </span>
        </div>
      </div>

      <svg
        viewBox={'0 0 ' + width + ' ' + height}
        preserveAspectRatio="none"
        className="h-44 w-full"
        role="img"
        aria-label="Net cash position chart"
      >
        <defs>
          <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--primary)" stopOpacity="0.26" />
            <stop offset="100%" stopColor="var(--primary)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((ratio) => (
          <line
            key={ratio}
            x1="10"
            x2={width - 10}
            y1={height * ratio}
            y2={height * ratio}
            stroke="var(--border)"
            strokeDasharray="3 5"
          />
        ))}
        <path d={prior.line} fill="none" stroke="var(--muted-foreground)" strokeOpacity="0.38" strokeWidth="1.6" strokeDasharray="5 4" />
        <path d={actual.area} fill={'url(#' + gradientId + ')'} />
        <path d={actual.line} fill="none" stroke="var(--primary)" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx={actual.points[actual.points.length - 1]?.x} cy={actual.points[actual.points.length - 1]?.y} r="4" fill="var(--primary)" stroke="var(--card)" strokeWidth="2" />
      </svg>

      <div className="flex justify-between px-1 text-[9px] uppercase tracking-wide text-muted-foreground">
        {WEEKS.filter((_, index) => index % 2 === 0).map((week) => (
          <span key={week}>{week}</span>
        ))}
      </div>
    </div>
  );
}

export default function DashboardPage({ module, menu }: WorkspacePageProps) {
  const user = useShellConfigStore((state) => state.user);
  const tenant = useShellConfigStore((state) => state.tenant);
  const language = useShellConfigStore((state) => state.language);
  const ability = useAppAbility();
  const navigate = useNavigate();
  const [tasks, setTasks] = useState(INITIAL_TASKS);

  const firstName = user?.name?.split(' ')[0] ?? 'there';
  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const totalAging = AGING.reduce((total, bucket) => total + bucket.amount, 0);
  const canApprove = ability.can('approve', 'Invoice');
  const showBriefing = hasFeature(user, 'ai_copilot');

  return (
    <PageShell>
      <PageHeader
        eyebrow={module.title + ' · ' + menu.title}
        title={greeting + ', ' + firstName}
        description={
          'Here is the operating picture for ' +
          (tenant?.tenant.name ?? 'your workspace') +
          '. Figures refresh from tenant-scoped caches, not from local state.'
        }
        meta={
          <>
            <Badge variant="outline" className="normal-case tracking-normal">
              <CalendarDays className="size-3" /> {tenant?.fiscalYearLabel ?? 'FY2026'} · Period 11
            </Badge>
            <Badge variant="success" className="normal-case tracking-normal">
              live
            </Badge>
            <span className="text-[11px] text-muted-foreground">
              {new Intl.DateTimeFormat(language === 'th' ? 'th-TH-u-nu-latn' : 'en-US', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              }).format(new Date())}
            </span>
          </>
        }
        actions={
          <>
            <Button variant="outline" size="sm" onClick={() => toast.info('Export queued', { description: 'A signed CSV link will arrive by email.' })}>
              <Download />
              Export
            </Button>
            <Button
              size="sm"
              onClick={() =>
                navigate({
                  to: '/$moduleId/$menuId',
                  params: { moduleId: 'accounting', menuId: 'invoices' },
                  search: { tab: 'overdue', section: 'receivables' },
                  replace: true,
                })
              }
            >
              Review exceptions
              <ArrowUpRight />
            </Button>
          </>
        }
      />

      {showBriefing ? (
        <div className="flex flex-col gap-2 rounded-xl border border-primary/20 bg-[linear-gradient(100deg,color-mix(in_oklab,var(--primary)_12%,transparent),transparent_65%)] p-3.5 sm:flex-row sm:items-center">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-primary/12 text-primary">
            <Sparkles className="size-4" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-semibold text-foreground">AI briefing · AR risk is improving</p>
            <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">
              90+ day receivables fell 18% week over week. Three invoices remain the biggest exposure — Siam
              Distribution, Aster Foods and Orion Metals.
            </p>
          </div>
          <Badge variant="default" className="w-fit normal-case tracking-normal">
            {canApprove ? 'You can approve' : 'Read-only'}
          </Badge>
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        <MetricCard
          label="Revenue MTD"
          value={formatCurrency(4820000, language, 'THB', true)}
          delta={12.4}
          footnote="vs October"
          icon="Wallet"
          tone="primary"
          trend={[24, 28, 26, 31, 34, 33, 38, 41, 39, 45]}
        />
        <MetricCard
          label="Open receivables"
          value={formatCurrency(1260000, language, 'THB', true)}
          delta={-3.1}
          footnote="128 invoices"
          icon="Receipt"
          tone="warning"
          trend={[42, 40, 41, 38, 36, 37, 34, 33, 31, 30]}
        />
        <MetricCard
          label="Inventory value"
          value={formatCurrency(8700000, language, 'THB', true)}
          delta={4.8}
          footnote="3 warehouses"
          icon="Boxes"
          tone="info"
          trend={[30, 31, 30, 33, 34, 36, 35, 37, 38, 39]}
        />
        <MetricCard
          label="Headcount"
          value="248"
          delta={2.1}
          footnote="6 open roles"
          icon="Users"
          tone="success"
          trend={[22, 22, 23, 23, 24, 24, 24, 25, 25, 26]}
        />
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel
          className="lg:col-span-2"
          title="Cash position"
          description="Bank + undeposited funds, compared with the prior quarter."
          actions={<Badge variant="success" className="normal-case tracking-normal">+38.4% QoQ</Badge>}
        >
          <CashflowChart />
        </Panel>

        <Panel
          title="Receivables aging"
          description="Outstanding balance by bucket"
          actions={<span className="text-[11px] text-muted-foreground tabular">{formatCurrency(totalAging, language, 'THB', true)}</span>}
        >
          <div className="space-y-3">
            {AGING.map((bucket) => (
              <div key={bucket.label}>
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-foreground">{bucket.label}</span>
                  <span className="tabular text-muted-foreground">{formatCurrency(bucket.amount, language, 'THB', true)}</span>
                </div>
                <ProgressBar value={bucket.percent} tone={bucket.tone} className="mt-1" />
              </div>
            ))}
          </div>
          <div className="mt-4 rounded-lg border border-border/70 bg-muted/25 p-2.5">
            <InfoRow label="Overdue share" value={<span className="text-warning">21%</span>} />
            <InfoRow label="Avg. days to pay" value="27.4 days" />
          </div>
        </Panel>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel className="lg:col-span-2" title="Recent activity" description="Cross-module events streamed into the shell.">
          <ol className="relative space-y-3 pl-1">
            {ACTIVITY.map((entry) => (
              <li key={entry.id} className="flex items-start gap-3">
                <span
                  className={cn(
                    'mt-1 size-2 shrink-0 rounded-full',
                    entry.tone === 'success' ? 'bg-success' : entry.tone === 'warning' ? 'bg-warning' : 'bg-info',
                  )}
                />
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-medium text-foreground">{entry.title}</span>
                  <span className="block text-[10px] text-muted-foreground">{entry.meta}</span>
                </span>
              </li>
            ))}
          </ol>
        </Panel>

        <Panel title="My tasks" description="Personal checklist scoped to your role.">
          <ul className="space-y-2">
            {tasks.map((task) => (
              <li key={task.id}>
                <label className="flex cursor-pointer items-start gap-2 rounded-md px-1 py-1 transition-colors hover:bg-muted/50">
                  <input
                    type="checkbox"
                    checked={task.done}
                    onChange={() =>
                      setTasks((current) =>
                        current.map((entry) => (entry.id === task.id ? { ...entry, done: !entry.done } : entry)),
                      )
                    }
                    className="mt-0.5 size-3.5 accent-[var(--primary)]"
                  />
                  <span className={cn('text-[11px] leading-snug', task.done ? 'text-muted-foreground line-through' : 'text-foreground')}>
                    {task.label}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2">
            <StatusPill status={tasks.every((task) => task.done) ? 'Complete' : 'In review'} />
            <span className="text-[10px] text-muted-foreground">
              {tasks.filter((task) => task.done).length}/{tasks.length} done
            </span>
          </div>
        </Panel>
      </div>
    </PageShell>
  );
}
