import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/core/components/ui/button';
import { Badge } from '@/core/components/ui/badge';
import { useAppAbility } from '@/core/utils/ability-context';

const REQUESTS = [
  { id: 'lr-1', name: 'Narin S.', type: 'Annual · 5d', initials: 'NS' },
  { id: 'lr-2', name: 'Pimchanok T.', type: 'Personal · 3d', initials: 'PT' },
  { id: 'lr-3', name: 'Krit A.', type: 'Sick · 1d', initials: 'KA' },
];

export default function PendingLeavesWidget() {
  const ability = useAppAbility();
  const canApprove = ability.can('approve', 'Leave');
  const [resolved, setResolved] = useState<string[]>([]);
  const pending = REQUESTS.filter((request) => !resolved.includes(request.id));

  const settle = (id: string, name: string, approved: boolean) => {
    setResolved((current) => [...current, id]);
    toast[approved ? 'success' : 'info'](approved ? 'Leave approved' : 'Leave declined', {
      description: name + ' · notification queued',
    });
  };

  return (
    <div className="rounded-lg border border-border/80 bg-card p-3 shadow-soft">
      <div className="flex items-center justify-between">
        <span className="text-[9px] font-semibold uppercase tracking-[0.16em] text-muted-foreground">
          Pending leave
        </span>
        <Badge variant="count">{pending.length}</Badge>
      </div>

      <div className="mt-2 space-y-1.5">
        {pending.length === 0 ? (
          <p className="py-3 text-center text-[11px] text-muted-foreground">Queue is clear.</p>
        ) : (
          pending.slice(0, 2).map((request) => (
            <div key={request.id} className="flex items-center gap-2 rounded-md border border-border/60 bg-muted/25 p-1.5">
              <span className="grid size-6 shrink-0 place-items-center rounded-full bg-primary/10 text-[9px] font-semibold text-primary">
                {request.initials}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[11px] font-medium text-foreground">{request.name}</span>
                <span className="block text-[10px] text-muted-foreground">{request.type}</span>
              </span>
              {canApprove ? (
                <span className="flex items-center gap-0.5">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-6 text-success hover:bg-success/10"
                    aria-label={'Approve ' + request.name}
                    onClick={() => settle(request.id, request.name, true)}
                  >
                    <Check className="size-3" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    className="size-6 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    aria-label={'Decline ' + request.name}
                    onClick={() => settle(request.id, request.name, false)}
                  >
                    <X className="size-3" />
                  </Button>
                </span>
              ) : (
                <span className="text-[9px] uppercase tracking-wide text-muted-foreground">view</span>
              )}
            </div>
          ))
        )}
      </div>
    </div>
  );
}
