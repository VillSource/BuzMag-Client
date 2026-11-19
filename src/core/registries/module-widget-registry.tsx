import { lazy, Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import type { ModuleWidgetDefinition } from '@/core/api/contracts';
import { Skeleton } from '@/core/components/ui/skeleton';
import { WidgetBoundary } from '@/core/components/guards/error-boundaries';
import { cn } from '@/core/utils/cn';

type WidgetComponent = LazyExoticComponent<ComponentType>;

/**
 * Dynamic widget registry. Modules only declare a registryKey; the shell owns
 * lazy loading, suspension and fault isolation for every sidebar widget.
 */
const WIDGET_REGISTRY: Record<string, WidgetComponent> = {
  'accounting-period-status': lazy(() => import('@/modules/accounting/widgets/accounting-period-widget')),
  'warehouse-capacity': lazy(() => import('@/modules/inventory/widgets/warehouse-capacity-widget')),
  'hrm-pending-leaves': lazy(() => import('@/modules/hrm/widgets/pending-leaves-widget')),
  'sales-pipeline-velocity': lazy(() => import('@/modules/sales/widgets/pipeline-velocity-widget')),
};

export function ModuleWidgetSlot({
  widget,
  className,
}: {
  widget?: ModuleWidgetDefinition;
  className?: string;
}) {
  if (!widget) return null;
  const Widget = WIDGET_REGISTRY[widget.registryKey];
  if (!Widget) return null;

  return (
    <div className={cn('mt-auto shrink-0 border-t border-border/70 bg-muted/20 p-2.5', className)}>
      <WidgetBoundary>
        <Suspense fallback={<Skeleton className="h-28 w-full" />}>
          <Widget />
        </Suspense>
      </WidgetBoundary>
    </div>
  );
}

export function hasRegisteredWidget(widget?: ModuleWidgetDefinition): boolean {
  return Boolean(widget && WIDGET_REGISTRY[widget.registryKey]);
}
