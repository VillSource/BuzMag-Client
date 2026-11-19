import { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Info, Plus, Search, Sparkles, Zap } from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { Input } from '@/core/components/ui/input';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Skeleton } from '@/core/components/ui/skeleton';
import { Switch } from '@/core/components/ui/switch';
import { getWorkflowActivityConfig } from '@/core/registries/workflow-activity-registry';
import { cn } from '@/core/utils/cn';
import type { ActivityDescriptor } from '@/modules/workflows/types/elsa.types';

export const ACTIVITY_DRAG_MIME = 'application/x-elsa-activity';

interface ActivityPaletteProps {
  descriptors: ActivityDescriptor[];
  isLoading?: boolean;
  onAddActivity: (descriptor: ActivityDescriptor) => void;
  headerSlot?: React.ReactNode;
  className?: string;
}

export function ActivityPalette({
  descriptors,
  isLoading = false,
  onAddActivity,
  headerSlot,
  className,
}: ActivityPaletteProps) {
  const [search, setSearch] = useState('');
  const [showSystem, setShowSystem] = useState(false);
  const [collapsedCategories, setCollapsedCategories] = useState<Record<string, boolean>>({});
  const [expandedDetailKey, setExpandedDetailKey] = useState<string | null>(null);

  const browsableCount = useMemo(
    () => descriptors.filter((d) => d.isBrowsable !== false).length,
    [descriptors],
  );

  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = descriptors.filter((d) => {
      if (!showSystem && d.isBrowsable === false) return false;
      if (!q) return true;
      return (
        (d.displayName ?? '').toLowerCase().includes(q) ||
        (d.name ?? '').toLowerCase().includes(q) ||
        (d.typeName ?? '').toLowerCase().includes(q) ||
        (d.category ?? '').toLowerCase().includes(q) ||
        (d.description ?? '').toLowerCase().includes(q)
      );
    });

    const buckets = new Map<string, ActivityDescriptor[]>();
    for (const item of filtered) {
      const cat = item.category || 'Other';
      const arr = buckets.get(cat) ?? [];
      arr.push(item);
      buckets.set(cat, arr);
    }

    return [...buckets.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, items]) => ({
        category,
        items: items.sort((a, b) =>
          (a.displayName || a.name || '').localeCompare(b.displayName || b.name || ''),
        ),
      }));
  }, [descriptors, search, showSystem]);

  const toggleCategory = (category: string) => {
    setCollapsedCategories((prev) => ({ ...prev, [category]: !prev[category] }));
  };

  return (
    <aside className={cn('flex h-full min-h-0 min-w-0 flex-col overflow-hidden border-r border-border bg-card', className)}>
      <div className="shrink-0 space-y-2.5 border-b border-border/80 p-3">
        <div className="flex min-w-0 items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5">
            <Sparkles className="size-3.5 shrink-0 text-primary" />
            <h2 className="truncate text-xs font-semibold tracking-tight text-foreground">Activities</h2>
          </div>
          <Badge variant="outline" className="shrink-0 px-1.5 py-0 text-[10px] tabular">
            {browsableCount} / {descriptors.length}
          </Badge>
        </div>

        <div className="relative">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Filter activities..."
            className="h-8 pl-8 text-xs"
          />
        </div>

        <label className="flex min-w-0 cursor-pointer items-center justify-between gap-2 text-[11px] text-muted-foreground">
          <span className="truncate">Include non-browsable</span>
          <Switch checked={showSystem} onCheckedChange={setShowSystem} className="shrink-0" />
        </label>
      </div>

      {headerSlot ? (
        <div className="min-w-0 shrink-0 border-b border-border/80 bg-muted/25 p-2.5">{headerSlot}</div>
      ) : null}

      <ScrollArea
        className="min-h-0 flex-1"
        viewportClassName="[&>div]:!block [&>div]:min-w-0 [&>div]:w-full"
      >
        <div className="min-w-0 space-y-1 p-2">
          {isLoading ? (
            <div className="space-y-2 p-1">
              {Array.from({ length: 8 }).map((_, idx) => (
                <Skeleton key={idx} className="h-12 w-full rounded-lg" />
              ))}
            </div>
          ) : grouped.length === 0 ? (
            <p className="px-2 py-8 text-center text-xs text-muted-foreground">
              No activities match &ldquo;{search}&rdquo;.
            </p>
          ) : (
            grouped.map(({ category, items }) => {
              const isCollapsed = Boolean(collapsedCategories[category]) && !search.trim();
              return (
                <div key={category} className="space-y-1">
                  <button
                    type="button"
                    onClick={() => toggleCategory(category)}
                    className="flex w-full min-w-0 items-center justify-between gap-2 rounded-md px-2 py-1.5 text-left text-[11px] font-semibold uppercase tracking-wider text-muted-foreground transition-colors hover:bg-muted/60 hover:text-foreground"
                  >
                    <span className="flex min-w-0 flex-1 items-center gap-1">
                      {isCollapsed ? (
                        <ChevronRight className="size-3 shrink-0" />
                      ) : (
                        <ChevronDown className="size-3 shrink-0" />
                      )}
                      <span className="truncate">{category}</span>
                    </span>
                    <span className="shrink-0 text-[10px] font-normal tabular">{items.length}</span>
                  </button>

                  {!isCollapsed ? (
                    <div className="space-y-1 pl-1">
                      {items.map((descriptor) => {
                        const itemKey = `${descriptor.typeName}:${descriptor.version ?? 1}`;
                        const title = descriptor.displayName || descriptor.name || descriptor.typeName;
                        const isTrigger = descriptor.kind === 'Trigger';
                        const config = getWorkflowActivityConfig(descriptor.typeName);
                        const browsableInputs = (descriptor.inputs ?? []).filter(
                          (i) => i.isBrowsable !== false && i.uiHint !== 'embedded-activity',
                        );
                        const browsableOutputs = (descriptor.outputs ?? []).filter(
                          (o) => o.isBrowsable !== false,
                        );
                        const isDetailOpen = expandedDetailKey === itemKey;
                        return (
                          <div
                            key={itemKey}
                            draggable
                            onDragStart={(event) => {
                              event.dataTransfer.setData(
                                ACTIVITY_DRAG_MIME,
                                descriptor.typeName || '',
                              );
                              event.dataTransfer.effectAllowed = 'copy';
                            }}
                            className="group rounded-lg border border-border/60 bg-background/60 p-2 transition-colors hover:border-primary/45 hover:bg-muted/40"
                          >
                            <div className="flex items-start gap-2">
                              <div className="min-w-0 flex-1 space-y-0.5">
                                <div className="flex min-w-0 items-center gap-1.5">
                                  {isTrigger ? (
                                    <Zap className="size-3 shrink-0 text-success" />
                                  ) : null}
                                  <span className="min-w-0 truncate text-xs font-medium text-foreground">
                                    {title}
                                  </span>
                                </div>
                                {descriptor.description ? (
                                  <p
                                    className={cn(
                                      'break-words text-[10px] leading-snug text-muted-foreground',
                                      !isDetailOpen && 'line-clamp-2',
                                    )}
                                  >
                                    {descriptor.description}
                                  </p>
                                ) : null}
                                <div className="flex flex-wrap items-center gap-1 pt-0.5">
                                  <Badge variant="outline" className="px-1 py-0 text-[9px]">
                                    {descriptor.kind ?? 'Action'}
                                  </Badge>
                                  {config?.subGroup ? (
                                    <Badge
                                      variant="outline"
                                      className="border-primary/30 bg-primary/10 px-1 py-0 text-[9px] text-primary"
                                    >
                                      {config.subGroup}
                                    </Badge>
                                  ) : null}
                                  {browsableInputs.length > 0 ? (
                                    <span className="text-[9px] text-muted-foreground tabular">
                                      {browsableInputs.length} in
                                    </span>
                                  ) : null}
                                  {browsableOutputs.length > 0 ? (
                                    <span className="text-[9px] text-muted-foreground tabular">
                                      {browsableOutputs.length} out
                                    </span>
                                  ) : null}
                                  {(descriptor.ports?.length ?? 0) > 0 ? (
                                    <span className="text-[9px] text-muted-foreground tabular">
                                      {descriptor.ports?.length} ports
                                    </span>
                                  ) : null}
                                </div>
                              </div>
                              <div className="flex shrink-0 items-center gap-1">
                                <button
                                  type="button"
                                  title={isDetailOpen ? 'Hide details' : `Inspect ${title} details`}
                                  aria-label={isDetailOpen ? 'Hide details' : `Inspect ${title} details`}
                                  onClick={() =>
                                    setExpandedDetailKey((prev) => (prev === itemKey ? null : itemKey))
                                  }
                                  className={cn(
                                    'rounded-md border p-1 transition-colors',
                                    isDetailOpen
                                      ? 'border-primary/50 bg-primary/10 text-primary'
                                      : 'border-border/70 bg-card text-muted-foreground hover:border-primary/50 hover:text-primary',
                                  )}
                                >
                                  <Info className="size-3.5" />
                                </button>
                                <button
                                  type="button"
                                  title={`Add ${title} to canvas`}
                                  onClick={() => onAddActivity(descriptor)}
                                  className="rounded-md border border-border/70 bg-card p-1 text-muted-foreground transition-colors hover:border-primary hover:bg-primary/10 hover:text-primary"
                                >
                                  <Plus className="size-3.5" />
                                </button>
                              </div>
                            </div>

                            {isDetailOpen ? (
                              <div className="mt-2 space-y-1.5 border-t border-border/60 pt-2 text-[10px]">
                                {config?.summary ? (
                                  <p className="break-words leading-snug text-foreground/90">
                                    {config.summary}
                                  </p>
                                ) : null}
                                {browsableInputs.length > 0 ? (
                                  <div className="space-y-0.5">
                                    <span className="font-semibold text-muted-foreground">Inputs:</span>
                                    <div className="flex flex-wrap gap-1">
                                      {browsableInputs.map((i) => (
                                        <code
                                          key={i.name}
                                          className="rounded bg-muted px-1 py-0.5 font-mono text-[9px] text-foreground"
                                        >
                                          {i.name}: {typeof i.typeName === 'string' ? i.typeName : 'Any'}
                                        </code>
                                      ))}
                                    </div>
                                  </div>
                                ) : null}
                                {browsableOutputs.length > 0 ? (
                                  <div className="space-y-0.5">
                                    <span className="font-semibold text-muted-foreground">Outputs:</span>
                                    <div className="flex flex-wrap gap-1">
                                      {browsableOutputs.map((o) => (
                                        <code
                                          key={o.name}
                                          className="rounded bg-muted px-1 py-0.5 font-mono text-[9px] text-foreground"
                                        >
                                          {o.name}: {typeof o.typeName === 'string' ? o.typeName : 'Any'}
                                        </code>
                                      ))}
                                    </div>
                                  </div>
                                ) : null}
                                {config?.example ? (
                                  <div className="rounded bg-muted/50 p-1.5">
                                    <span className="font-semibold text-primary">
                                      Example: {config.example.title}
                                    </span>
                                    <p className="break-words text-muted-foreground">
                                      {config.example.description}
                                    </p>
                                  </div>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                    </div>
                  ) : null}
                </div>
              );
            })
          )}
        </div>
      </ScrollArea>
    </aside>
  );
}
