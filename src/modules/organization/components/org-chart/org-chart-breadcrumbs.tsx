import { Building2, ChevronRight, X } from 'lucide-react';
import { Button } from '@/core/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/core/components/ui/tooltip';
import { cn } from '@/core/utils/cn';
import type { OuBreadcrumbItem } from '@/modules/organization/utils/org-chart-graph';

interface OrgChartBreadcrumbsProps {
  items: readonly OuBreadcrumbItem[];
  onSelectFocusOu: (refId: string) => void;
}

export function OrgChartBreadcrumbs({
  items,
  onSelectFocusOu,
}: OrgChartBreadcrumbsProps) {
  if (items.length === 0) return null;

  return (
    <div className="flex items-center justify-between gap-2 border-b border-border/70 bg-primary/5 px-3 py-1.5 sm:px-4">
      <nav
        aria-label="Focused Organization Unit Path"
        className="flex min-w-0 flex-1 items-center gap-1 overflow-x-auto text-xs"
      >
        <button
          type="button"
          onClick={() => onSelectFocusOu('')}
          className="inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 font-medium text-muted-foreground transition-colors hover:bg-background hover:text-foreground"
        >
          <Building2 className="size-3.5 text-primary" />
          <span>All OUs</span>
        </button>

        {items.map((item, idx) => {
          const isLast = idx === items.length - 1;
          const label = `${item.code} · ${item.name}`;
          return (
            <div key={item.refId} className="flex min-w-0 shrink-0 items-center gap-1">
              <ChevronRight className="size-3.5 shrink-0 text-muted-foreground/70" />
              <Tooltip delayDuration={300}>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    disabled={isLast}
                    onClick={() => onSelectFocusOu(item.refId)}
                    className={cn(
                      'max-w-[12rem] truncate rounded px-1.5 py-0.5 transition-colors',
                      isLast
                        ? 'bg-background font-semibold text-foreground shadow-2xs'
                        : 'font-medium text-muted-foreground hover:bg-background hover:text-foreground',
                    )}
                  >
                    {label}
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-xs break-words [overflow-wrap:anywhere]">
                  {label}
                </TooltipContent>
              </Tooltip>
            </div>
          );
        })}
      </nav>

      <Button
        type="button"
        size="sm"
        variant="ghost"
        onClick={() => onSelectFocusOu('')}
        className="h-6 shrink-0 gap-1 px-2 text-[11px] text-muted-foreground hover:text-foreground"
      >
        <X className="size-3" />
        <span className="hidden sm:inline">Exit Focus</span>
        <kbd className="hidden rounded border border-border bg-background px-1 text-[9px] font-mono sm:inline">
          Esc
        </kbd>
      </Button>
    </div>
  );
}
