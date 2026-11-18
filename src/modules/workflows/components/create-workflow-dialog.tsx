import { useEffect, useState, type FormEvent } from 'react';
import { Check, CheckCircle2, CircleDot, GitBranch, ListOrdered, XCircle } from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { Textarea } from '@/core/components/ui/textarea';
import { cn } from '@/core/utils/cn';
import { checkWorkflowNameUnique } from '@/modules/workflows/api/elsa-api';
import type { ElsaWorkflowKind } from '@/modules/workflows/types/elsa.types';

interface CreateWorkflowDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultKind?: ElsaWorkflowKind;
  isSubmitting?: boolean;
  onConfirm: (payload: {
    name: string;
    description: string;
    workflowKind: ElsaWorkflowKind;
  }) => void | Promise<void>;
}

const WORKFLOW_KIND_OPTIONS: Array<{
  kind: ElsaWorkflowKind;
  title: string;
  rootType: string;
  badge?: string;
  summary: string;
  icon: typeof GitBranch;
}> = [
  {
    kind: 'flowchart',
    title: 'Flowchart',
    rootType: 'Elsa.Flowchart',
    badge: 'Default',
    summary: 'Free-form 2D graph with directional ports, decisions, switches, loops, and nested subflows.',
    icon: GitBranch,
  },
  {
    kind: 'sequence',
    title: 'Sequence',
    rootType: 'Elsa.Sequence',
    summary: 'Strictly ordered top-to-bottom linear pipeline with one-click step insertion and reordering.',
    icon: ListOrdered,
  },
  {
    kind: 'statemachine',
    title: 'State Machine',
    rootType: 'Elsa.StateMachine',
    summary: 'Event-driven states with Entry/Exit activities and guarded transitions triggered by events or timers.',
    icon: CircleDot,
  },
];

export function CreateWorkflowDialog({
  open,
  onOpenChange,
  defaultKind = 'flowchart',
  isSubmitting = false,
  onConfirm,
}: CreateWorkflowDialogProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [workflowKind, setWorkflowKind] = useState<ElsaWorkflowKind>(defaultKind);
  const [nameError, setNameError] = useState<string | null>(null);
  const [nameUnique, setNameUnique] = useState<boolean | null>(null);

  useEffect(() => {
    if (!open) return;
    setName('');
    setDescription('');
    setWorkflowKind(defaultKind);
    setNameError(null);
    setNameUnique(null);
  }, [open, defaultKind]);

  useEffect(() => {
    if (!open) return;
    const trimmed = name.trim();
    if (!trimmed) {
      setNameUnique(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void checkWorkflowNameUnique(trimmed)
        .then((ok) => {
          if (!cancelled) setNameUnique(ok);
        })
        .catch(() => {
          if (!cancelled) setNameUnique(null);
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [open, name]);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setNameError('Workflow name is required.');
      return;
    }
    setNameError(null);
    void onConfirm({
      name: trimmed,
      description: description.trim(),
      workflowKind,
    });
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <form onSubmit={handleSubmit} className="space-y-4">
          <DialogHeader>
            <DialogTitle>Create New Workflow</DialogTitle>
            <DialogDescription>
              Select an execution architecture and enter a required definition name to open the
              tailored Elsa 3.9 Studio editor.
            </DialogDescription>
          </DialogHeader>

          {/* Workflow Type Radio Cards */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">Workflow Type</Label>
            <div
              role="radiogroup"
              aria-label="Workflow type"
              className="grid grid-cols-1 gap-2.5 sm:grid-cols-3"
            >
              {WORKFLOW_KIND_OPTIONS.map((option) => {
                const Icon = option.icon;
                const selected = workflowKind === option.kind;
                return (
                  <button
                    key={option.kind}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    data-testid={`create-workflow-kind-${option.kind}`}
                    onClick={() => setWorkflowKind(option.kind)}
                    className={cn(
                      'group relative flex flex-col items-start gap-2 rounded-xl border p-3 text-left transition-all',
                      selected
                        ? 'border-primary bg-primary/8 ring-2 ring-primary/25 shadow-xs'
                        : 'border-border bg-background/60 hover:border-primary/45 hover:bg-muted/35',
                    )}
                  >
                    <div className="flex w-full items-center justify-between gap-2">
                      <span
                        className={cn(
                          'grid size-8 place-items-center rounded-lg border transition-colors',
                          selected
                            ? 'border-primary/40 bg-primary/15 text-primary'
                            : 'border-border bg-card text-muted-foreground group-hover:text-foreground',
                        )}
                      >
                        <Icon className="size-4" />
                      </span>

                      <div className="flex items-center gap-1">
                        {option.badge ? (
                          <Badge variant={selected ? 'default' : 'outline'} className="px-1.5 py-0 text-[9px]">
                            {option.badge}
                          </Badge>
                        ) : null}
                        {selected ? (
                          <span className="grid size-4 place-items-center rounded-full bg-primary text-primary-foreground">
                            <Check className="size-2.5" />
                          </span>
                        ) : null}
                      </div>
                    </div>

                    <div className="space-y-1">
                      <p className="text-xs font-semibold text-foreground">{option.title}</p>
                      <p className="font-mono text-[10px] text-muted-foreground">{option.rootType}</p>
                      <p className="text-[11px] leading-snug text-muted-foreground">
                        {option.summary}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Required Workflow Name */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="create-workflow-name" className="text-xs font-semibold text-foreground">
                Workflow Name <span className="text-destructive">*</span>
              </Label>
              {nameUnique === true ? (
                <span className="inline-flex items-center gap-1 text-[10px] text-success">
                  <CheckCircle2 className="size-3" />
                  Name available
                </span>
              ) : nameUnique === false ? (
                <span className="inline-flex items-center gap-1 text-[10px] text-warning">
                  <XCircle className="size-3" />
                  Name already exists on server
                </span>
              ) : null}
            </div>
            <Input
              id="create-workflow-name"
              autoFocus
              required
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (nameError && e.target.value.trim()) setNameError(null);
              }}
              placeholder={
                workflowKind === 'statemachine'
                  ? 'e.g. Order Lifecycle State Machine'
                  : workflowKind === 'sequence'
                    ? 'e.g. Invoice Approval Sequence'
                    : 'e.g. Customer Onboarding Flow'
              }
              className="text-xs"
            />
            {nameError ? <p className="text-xs font-medium text-destructive">{nameError}</p> : null}
          </div>

          {/* Optional Description */}
          <div className="space-y-1.5">
            <Label htmlFor="create-workflow-description" className="text-xs font-semibold text-foreground">
              Description <span className="font-normal text-muted-foreground">(Optional)</span>
            </Label>
            <Textarea
              id="create-workflow-description"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Summarize what this workflow automates..."
              className="text-xs"
            />
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={() => onOpenChange(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={isSubmitting || !name.trim()}>
              {isSubmitting ? 'Opening Studio...' : 'Create & Open Studio'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
