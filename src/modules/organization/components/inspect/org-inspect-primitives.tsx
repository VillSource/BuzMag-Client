import type { ReactNode } from 'react';
import { cn } from '@/core/utils/cn';
import { SAFE_BREAK_CLASS } from '@/modules/organization/components/org-chart/org-chart-text';

export function InspectActionBar({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return <div className={cn('flex flex-wrap gap-1.5', className)}>{children}</div>;
}

export function InspectInfoCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-1 rounded-xl border border-border/75 p-3', className)}>
      {children}
    </div>
  );
}

export function InspectSection({
  title,
  count,
  action,
  children,
  className,
}: {
  title: string;
  count?: number;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          {title}
          {count !== undefined ? ` (${String(count)})` : ''}
        </h3>
        {action}
      </div>
      {children}
    </div>
  );
}

export function InspectEntityLink({
  label,
  onClick,
  className,
}: {
  label: string;
  onClick?: () => void;
  className?: string;
}) {
  if (!onClick) {
    return <span className={cn(SAFE_BREAK_CLASS, className)}>{label}</span>;
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        'text-left font-medium text-primary hover:underline',
        SAFE_BREAK_CLASS,
        className,
      )}
    >
      {label}
    </button>
  );
}

export function InspectEmptyBox({ message }: { message: string }) {
  return (
    <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-3 text-xs text-muted-foreground">
      {message}
    </div>
  );
}
