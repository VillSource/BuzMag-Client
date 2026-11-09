import { Boxes } from 'lucide-react';
import { ProgressBar } from '@/core/components/ui/page-kit';

const WAREHOUSES = [
  { name: 'Bangkok DC', used: 68, tone: 'primary' as const },
  { name: 'Jakarta Hub', used: 84, tone: 'warning' as const },
  { name: 'Bandung DC', used: 41, tone: 'success' as const },
];

export default function WarehouseCapacityWidget() {
  return (
    <div className="rounded-lg border border-border/80 bg-card p-3 shadow-soft">
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Warehouse capacity
        </span>
        <Boxes className="size-3.5 text-muted-foreground" />
      </div>
      <div className="mt-2 space-y-2">
        {WAREHOUSES.map((warehouse) => (
          <div key={warehouse.name}>
            <div className="flex items-center justify-between text-[11px]">
              <span className="truncate text-foreground">{warehouse.name}</span>
              <span className="tabular text-muted-foreground">{warehouse.used}%</span>
            </div>
            <ProgressBar value={warehouse.used} tone={warehouse.tone} className="mt-1 h-1" />
          </div>
        ))}
      </div>
    </div>
  );
}
