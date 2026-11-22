import type { ReactNode } from 'react';
import { useId } from 'react';
import { ArrowDownRight, ArrowUpRight, ChevronRight } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import { Badge } from '@/core/components/ui/badge';
import { ModuleIcon } from '@/core/components/shell/module-icon';
import { buildChartGeometry } from '@/core/utils/chart-geometry';

export function PageShell({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-[1560px] animate-fade-up flex-col gap-5 p-4 pb-24 sm:p-6 lg:p-7 lg:pb-7',
        className,
      )}
    >
      {children}
    </div>
  );
}

interface WorkspaceTableShellProps {
  /** Left side of the slim 1-line utility bar (e.g., record count & status pills). */
  meta?: ReactNode;
  /** Right side of the slim 1-line utility bar (e.g., actions, toggles, create button). */
  actions?: ReactNode;
  /** Optional collapsible summary strip rendered between the utility bar and workspace body. */
  summary?: ReactNode;
  children: ReactNode;
  className?: string;
}

/**
 * Full-bleed vertical workspace shell for high-density DataGrid & tree pages.
 * Omits bulky PageHeader/Panel chrome in favor of a slim 1-line utility bar and a flex-1 viewport body.
 */
export function WorkspaceTableShell({
  meta,
  actions,
  summary,
  children,
  className,
}: WorkspaceTableShellProps) {
  return (
    <div
      className={cn(
        'flex min-h-full w-full flex-col pb-24 md:h-full md:min-h-0 md:overflow-hidden md:pb-0',
        className,
      )}
    >
      {meta || actions ? (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border/70 bg-card/60 px-3 py-2 sm:px-4">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">{meta}</div>
          <div className="flex flex-wrap items-center gap-1.5">{actions}</div>
        </div>
      ) : null}
      {summary ? (
        <div className="shrink-0 border-b border-border/70 bg-muted/15 px-3 py-2.5 sm:px-4">
          {summary}
        </div>
      ) : null}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col bg-background">{children}</div>
    </div>
  );
}

interface PageHeaderProps {
  eyebrow?: string;
  title: string;
  description?: string;
  actions?: ReactNode;
  meta?: ReactNode;
}

export function PageHeader({ eyebrow, title, description, actions, meta }: PageHeaderProps) {
  return (
    <header className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="min-w-0 space-y-1.5">
        {eyebrow ? (
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-muted-foreground">
            <span className="inline-block size-1.5 rounded-full bg-primary" />
            {eyebrow}
          </div>
        ) : null}
        <h1 className="truncate text-2xl font-semibold tracking-tight text-foreground">{title}</h1>
        {description ? <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p> : null}
        {meta ? <div className="flex flex-wrap items-center gap-2 pt-1">{meta}</div> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  );
}

interface PanelProps {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
  footer?: ReactNode;
}

export function Panel({ title, description, actions, children, className, bodyClassName, footer }: PanelProps) {
  return (
    <section className={cn('overflow-hidden rounded-xl border border-border/80 bg-card shadow-soft', className)}>
      {title || actions ? (
        <div className="flex flex-col gap-3 border-b border-border/70 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            {title ? <h2 className="text-sm font-semibold tracking-tight text-foreground">{title}</h2> : null}
            {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
          </div>
          {actions ? <div className="flex w-full shrink-0 flex-wrap items-center gap-1.5 sm:w-auto">{actions}</div> : null}
        </div>
      ) : null}
      <div className={cn('p-4', bodyClassName)}>{children}</div>
      {footer ? <div className="border-t border-border/70 px-4 py-3">{footer}</div> : null}
    </section>
  );
}

type MetricTone = 'primary' | 'success' | 'warning' | 'info';

const TONE_ICON: Record<MetricTone, string> = {
  primary: 'bg-primary/10 text-primary',
  success: 'bg-success/10 text-success',
  warning: 'bg-warning/10 text-warning',
  info: 'bg-info/10 text-info',
};

interface MetricCardProps {
  label: string;
  value: string;
  delta?: number;
  footnote?: string;
  icon?: string;
  trend?: number[];
  tone?: MetricTone;
}

export function MetricCard({ label, value, delta, footnote, icon, trend, tone = 'primary' }: MetricCardProps) {
  const gradientId = useId();
  const geometry = buildChartGeometry(trend ?? [], 100, 32, 2);
  const positive = (delta ?? 0) >= 0;

  return (
    <div className="group relative overflow-hidden rounded-xl border border-border/80 bg-card p-4 shadow-soft transition-shadow hover:shadow-float">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className="mt-2 truncate text-[1.65rem] font-semibold leading-none tracking-tight tabular text-foreground">{value}</p>
        </div>
        {icon ? (
          <span className={cn('grid size-9 shrink-0 place-items-center rounded-lg', TONE_ICON[tone])}>
            <ModuleIcon name={icon} className="size-4" />
          </span>
        ) : null}
      </div>

      <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          {typeof delta === 'number' ? (
            <span
              className={cn(
                'inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular',
                positive ? 'bg-success/10 text-success' : 'bg-destructive/10 text-destructive',
              )}
            >
              {positive ? <ArrowUpRight className="size-3" /> : <ArrowDownRight className="size-3" />}
              {Math.abs(delta).toFixed(1)}%
            </span>
          ) : null}
          {footnote ? <span className="truncate text-[11px] text-muted-foreground">{footnote}</span> : null}
        </div>

        {trend && trend.length > 1 ? (
          <svg viewBox="0 0 100 32" className="hidden h-8 w-24 shrink-0 sm:block" role="presentation">
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="currentColor" stopOpacity="0.28" />
                <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={geometry.area} fill={'url(#' + gradientId + ')'} className="text-primary" />
            <path d={geometry.line} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" className="text-primary" />
          </svg>
        ) : null}
      </div>
    </div>
  );
}

const STATUS_TONES: Record<string, 'success' | 'warning' | 'destructive' | 'info' | 'outline'> = {
  paid: 'success',
  complete: 'success',
  completed: 'success',
  approved: 'success',
  active: 'success',
  healthy: 'success',
  'in stock': 'success',
  'on track': 'success',
  due: 'warning',
  pending: 'warning',
  'in review': 'warning',
  low: 'warning',
  'at risk': 'warning',
  review: 'warning',
  overdue: 'destructive',
  blocked: 'destructive',
  'out of stock': 'destructive',
  declined: 'destructive',
  failed: 'destructive',
  draft: 'outline',
  new: 'info',
  processing: 'info',
  open: 'info',
  scheduled: 'info',
};

export function StatusPill({ status, className }: { status: string; className?: string }) {
  const tone = STATUS_TONES[status.toLowerCase()] ?? 'outline';
  return (
    <Badge variant={tone} className={cn('normal-case', className)}>
      {status}
    </Badge>
  );
}

interface ProgressBarProps {
  value: number;
  tone?: 'primary' | 'success' | 'warning' | 'destructive';
  className?: string;
}

const PROGRESS_TONE: Record<NonNullable<ProgressBarProps['tone']>, string> = {
  primary: 'bg-primary',
  success: 'bg-success',
  warning: 'bg-warning',
  destructive: 'bg-destructive',
};

export function ProgressBar({ value, tone = 'primary', className }: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, value));
  return (
    <div className={cn('h-1.5 w-full overflow-hidden rounded-full bg-muted', className)}>
      <div
        className={cn('h-full rounded-full transition-[width] duration-500', PROGRESS_TONE[tone])}
        style={{ width: clamped + '%' }}
      />
    </div>
  );
}

interface EmptyStateProps {
  icon?: string;
  title: string;
  body?: string;
  action?: ReactNode;
}

export function EmptyState({ icon = 'Inbox', title, body, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-12 text-center">
      <span className="grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
        <ModuleIcon name={icon} className="size-5" />
      </span>
      <p className="text-sm font-medium text-foreground">{title}</p>
      {body ? <p className="max-w-sm text-xs leading-relaxed text-muted-foreground">{body}</p> : null}
      {action ? <div className="pt-2">{action}</div> : null}
    </div>
  );
}

export function InfoRow({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 border-b border-border/60 py-2.5 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-right text-xs font-medium text-foreground">{value}</span>
    </div>
  );
}

export function MiniLink({ children, onClick }: { children: ReactNode; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-0.5 text-xs font-medium text-primary transition-opacity hover:opacity-80"
    >
      {children}
      <ChevronRight className="size-3.5" />
    </button>
  );
}
