import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { ProgressBar } from '@/core/components/ui/page-kit';

/** Sidebar widget registered by the Accounting module (contract-driven). */
export default function AccountingPeriodWidget() {
  return (
    <div className="rounded-lg border border-border/80 bg-card p-3 shadow-soft">
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Fiscal period
        </span>
        <Badge variant="success" className="normal-case tracking-normal">
          Open
        </Badge>
      </div>
      <p className="mt-1 text-[13px] font-semibold text-foreground">FY2026 · Period 11</p>
      <ProgressBar value={72} className="mt-2" />
      <div className="mt-1.5 flex items-center justify-between text-[10px] text-muted-foreground">
        <span>Day 22 of 30</span>
        <span>Closes 30 Nov</span>
      </div>
      <Button variant="outline" size="sm" className="mt-2.5 h-7 w-full text-[11px]">
        Review close checklist
      </Button>
    </div>
  );
}
