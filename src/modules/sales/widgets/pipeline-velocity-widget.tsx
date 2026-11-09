import { TrendingUp } from 'lucide-react';
import { buildChartGeometry } from '@/core/utils/chart-geometry';

const VELOCITY = [18, 22, 21, 27, 25, 32, 36, 34, 39, 43];
const geometry = buildChartGeometry(VELOCITY, 100, 28, 2);

export default function PipelineVelocityWidget() {
  return (
    <div className="rounded-lg border border-border/80 bg-card p-3 shadow-soft">
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Pipeline velocity
        </span>
        <TrendingUp className="size-3.5 text-success" />
      </div>
      <div className="mt-1 flex items-end justify-between gap-2">
        <div>
          <p className="text-lg font-semibold leading-none tabular text-foreground">43 days</p>
          <p className="mt-1 text-[10px] text-muted-foreground">9 days faster than Q3</p>
        </div>
        <svg viewBox="0 0 100 28" className="h-7 w-20 text-success">
          <path d={geometry.line} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      </div>
      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <div className="rounded-md bg-muted/50 px-2 py-1.5">
          <p className="text-[9px] uppercase tracking-wide text-muted-foreground">Win rate</p>
          <p className="text-xs font-semibold text-foreground">31.4%</p>
        </div>
        <div className="rounded-md bg-muted/50 px-2 py-1.5">
          <p className="text-[9px] uppercase tracking-wide text-muted-foreground">Open value</p>
          <p className="text-xs font-semibold text-foreground">฿18.2M</p>
        </div>
      </div>
    </div>
  );
}
