import type { LucideIcon } from 'lucide-react';
import { MessageSquare } from 'lucide-react';
import { cn } from '@/core/utils/cn';

interface ChatEmptyStateProps {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

export function ChatEmptyState({
  icon: Icon = MessageSquare,
  title,
  description,
  action,
  className,
}: ChatEmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-2.5 px-6 py-10 text-center',
        className,
      )}
    >
      <div className="grid size-11 place-items-center rounded-2xl border border-border/80 bg-muted/60 text-muted-foreground">
        <Icon className="size-5" aria-hidden="true" />
      </div>
      <div className="space-y-1">
        <p className="text-sm font-semibold text-foreground">{title}</p>
        {description ? (
          <p className="mx-auto max-w-xs text-xs leading-relaxed text-muted-foreground">
            {description}
          </p>
        ) : null}
      </div>
      {action ? <div className="pt-1">{action}</div> : null}
    </div>
  );
}
