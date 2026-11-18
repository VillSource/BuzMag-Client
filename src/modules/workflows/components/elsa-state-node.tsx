import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  AlertTriangle,
  ArrowRight,
  ArrowRightLeft,
  CheckCircle2,
  CircleDot,
  Clock,
  Copy,
  Flag,
  Loader2,
  LogIn,
  LogOut,
  Play,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { cn } from '@/core/utils/cn';
import type { ElsaFlowchartActivity, ElsaStateNodeData } from '@/modules/workflows/types/elsa.types';
import { formatDurationMs } from '@/modules/workflows/utils/flowchart-mapper';
import { EXEC_BADGE, EXEC_RING } from '@/modules/workflows/utils/workflow-node-helpers';

type ElsaStateFlowNode = Node<ElsaStateNodeData, 'elsaState'>;

function formatActivitySlotLabel(act: ElsaFlowchartActivity | null | undefined): string {
  if (!act) return 'Not configured';
  return act.metadata?.displayText || act.name || act.type.split('.').pop() || act.type;
}

export const ElsaStateNode = memo(function ElsaStateNode({
  id,
  data,
  selected,
}: NodeProps<ElsaStateFlowNode>) {
  const {
    state,
    isInitial,
    isFinal,
    outboundCount,
    execution,
    readOnly,
    onSetInitial,
    onToggleFinal,
    onCloneState,
    onDeleteState,
  } = data;

  const displayTitle = state.metadata?.displayText || state.name || 'State';
  const hasSeparateIdentifier = displayTitle !== state.name;
  const roleSubtitle =
    state.metadata?.description ||
    (isInitial && isFinal
      ? 'Initial & terminal state'
      : isInitial
        ? 'Entry state when machine starts'
        : isFinal
          ? 'Terminal completion state'
          : 'Intermediate machine state');
  const execStatus = execution?.status;
  const stateKind =
    isInitial && isFinal
      ? 'initial-final'
      : isInitial
        ? 'initial'
        : isFinal
          ? 'final'
          : 'normal';

  return (
    <div
      data-state-kind={stateKind}
      className={cn(
        'group relative w-[288px] rounded-2xl border bg-card text-card-foreground shadow-soft transition-all',
        execStatus
          ? EXEC_RING[execStatus]
          : isFinal
            ? 'border-warning/75 ring-2 ring-warning/15 hover:border-warning'
            : isInitial
              ? 'border-success/65 hover:border-success'
              : 'border-border hover:border-primary/60',
        selected && 'border-primary ring-2 ring-primary/35 shadow-float',
      )}
    >
      {/* Left Target Handle (Inbound Transitions) */}
      <Handle
        id="In"
        type="target"
        position={Position.Left}
        className="!size-3.5 !border-2 !border-card !bg-muted-foreground transition-all group-hover:!scale-110 group-hover:!bg-primary"
      />

      <div className="overflow-hidden rounded-[calc(1rem-1px)]">
        {/* Top State-Role Accent Rail */}
        <div
          className={cn(
            'h-1 w-full transition-colors',
            isInitial && isFinal
              ? 'bg-gradient-to-r from-success via-primary to-warning'
              : isInitial
                ? 'bg-success'
                : isFinal
                  ? 'bg-warning'
                  : 'bg-primary/55',
          )}
        />

        {/* Header Bar */}
        <div
          className={cn(
            'flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2',
            isFinal
              ? 'bg-warning/[0.06]'
              : isInitial
                ? 'bg-success/[0.06]'
                : 'bg-muted/35',
          )}
        >
          <div className="flex min-w-0 items-center gap-1.5">
            {isInitial ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-success/35 bg-success/15 px-2 py-0.5 text-[10px] font-semibold text-success">
                <Play className="size-2.5 fill-current" />
                Initial
              </span>
            ) : null}

            {isFinal ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-warning/40 bg-warning/15 px-2 py-0.5 text-[10px] font-semibold text-warning">
                <Flag className="size-2.5" />
                Final
              </span>
            ) : null}

            {!isInitial && !isFinal ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-primary/25 bg-primary/10 px-2 py-0.5 text-[10px] font-semibold text-primary">
                <CircleDot className="size-2.5" />
                Normal
              </span>
            ) : null}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {!readOnly ? (
              <div
                className={cn(
                  'flex items-center gap-0.5 transition-opacity',
                  selected
                    ? 'opacity-100'
                    : 'opacity-0 group-hover:opacity-100 group-focus-within:opacity-100',
                )}
              >
                {!isInitial && onSetInitial ? (
                  <button
                    type="button"
                    title="Set as Initial State"
                    aria-label={`Set ${displayTitle} as initial state`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onSetInitial(id);
                    }}
                    className="nodrag rounded p-1 text-muted-foreground transition-colors hover:bg-success/15 hover:text-success"
                  >
                    <Play className="size-3" />
                  </button>
                ) : null}

                {onToggleFinal ? (
                  <button
                    type="button"
                    title={isFinal ? 'Switch to Normal State' : 'Mark as Final State'}
                    aria-label={
                      isFinal
                        ? `Switch ${displayTitle} to normal state`
                        : `Mark ${displayTitle} as final state`
                    }
                    onClick={(event) => {
                      event.stopPropagation();
                      onToggleFinal(id);
                    }}
                    className={cn(
                      'nodrag rounded p-1 transition-colors',
                      isFinal
                        ? 'text-warning hover:bg-warning/15'
                        : 'text-muted-foreground hover:bg-warning/15 hover:text-warning',
                    )}
                  >
                    <Flag className={cn('size-3', isFinal && 'fill-current')} />
                  </button>
                ) : null}

                {onCloneState ? (
                  <button
                    type="button"
                    title="Clone state"
                    aria-label={`Clone state ${displayTitle}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onCloneState(id);
                    }}
                    className="nodrag rounded p-1 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
                  >
                    <Copy className="size-3" />
                  </button>
                ) : null}

                {onDeleteState ? (
                  <button
                    type="button"
                    title="Delete state"
                    aria-label={`Delete state ${displayTitle}`}
                    onClick={(event) => {
                      event.stopPropagation();
                      onDeleteState(id);
                    }}
                    className="nodrag rounded p-1 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                  >
                    <Trash2 className="size-3" />
                  </button>
                ) : null}
              </div>
            ) : null}

            {execution ? (
              <Badge
                variant={EXEC_BADGE[execution.status]}
                className="shrink-0 gap-1 px-1.5 py-0 text-[10px]"
              >
                {execution.status === 'Running' ? (
                  <Loader2 className="size-2.5 animate-spin" />
                ) : null}
                {execution.status === 'Completed' ? <CheckCircle2 className="size-2.5" /> : null}
                {execution.status === 'Faulted' ? <AlertTriangle className="size-2.5" /> : null}
                {execution.status}
              </Badge>
            ) : null}
          </div>
        </div>

        {/* State Identity & Lifecycle Hooks */}
        <div className="space-y-2.5 px-3 py-2.5">
          <div className="flex items-start gap-2.5">
            {isFinal && !isInitial ? (
              <div
                aria-hidden="true"
                className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-full border-2 border-warning/75 bg-warning/10"
              >
                <span className="size-2.5 rounded-full bg-warning" />
              </div>
            ) : isInitial ? (
              <div
                aria-hidden="true"
                className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border border-success/35 bg-success/12 text-success"
              >
                <Play className="size-3.5 fill-current" />
              </div>
            ) : (
              <div
                aria-hidden="true"
                className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl border border-primary/25 bg-primary/10 text-primary"
              >
                <CircleDot className="size-3.5" />
              </div>
            )}

            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-foreground">{displayTitle}</p>
              <p className="truncate text-[10px] text-muted-foreground">
                {hasSeparateIdentifier ? (
                  <span className="font-mono text-foreground/75">{state.name} · </span>
                ) : null}
                {roleSubtitle}
              </p>
            </div>
          </div>

          {/* Entry / Exit Hook Slots */}
          <div className="space-y-1.5 text-[10px]">
            <div
              className={cn(
                'flex items-center justify-between gap-2 rounded-lg border px-2 py-1',
                state.entry
                  ? 'border-success/30 bg-success/[0.06]'
                  : 'border-dashed border-border/70 bg-muted/25',
              )}
            >
              <span className="inline-flex shrink-0 items-center gap-1 font-medium text-muted-foreground">
                <LogIn className="size-3 text-success" />
                On Entry
              </span>
              <span
                className={cn(
                  'max-w-[164px] truncate font-mono',
                  state.entry ? 'font-medium text-foreground' : 'text-muted-foreground/75',
                )}
              >
                {formatActivitySlotLabel(state.entry)}
              </span>
            </div>

            <div
              className={cn(
                'flex items-center justify-between gap-2 rounded-lg border px-2 py-1',
                state.exit
                  ? 'border-warning/30 bg-warning/[0.06]'
                  : 'border-dashed border-border/70 bg-muted/25',
              )}
            >
              <span className="inline-flex shrink-0 items-center gap-1 font-medium text-muted-foreground">
                <LogOut className="size-3 text-warning" />
                On Exit
              </span>
              <span
                className={cn(
                  'max-w-[164px] truncate font-mono',
                  state.exit ? 'font-medium text-foreground' : 'text-muted-foreground/75',
                )}
              >
                {formatActivitySlotLabel(state.exit)}
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/20 px-3 py-1.5 text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 tabular">
            <ArrowRightLeft className="size-3" />
            {outboundCount} {outboundCount === 1 ? 'transition' : 'transitions'}
          </span>

          {execution ? (
            <span className="inline-flex items-center gap-1 tabular">
              <Clock className="size-3" />
              {execution.status === 'Running' ? 'Active' : formatDurationMs(execution.durationMs)}
            </span>
          ) : isFinal ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-warning">
              <Flag className="size-2.5" />
              Terminal
            </span>
          ) : outboundCount === 0 ? (
            <span className="inline-flex items-center gap-1 text-[10px] font-medium text-primary">
              Drag Out
              <ArrowRight className="size-2.5" />
            </span>
          ) : (
            <span className="text-[10px] text-muted-foreground/80">Drag Out to branch</span>
          )}
        </div>
      </div>

      {/* Right Source Handle (Outbound Transitions) */}
      <Handle
        id="Out"
        type="source"
        position={Position.Right}
        className={cn(
          '!border-2 !border-card transition-all group-hover:!scale-110',
          isFinal ? '!size-3 !bg-warning/65 group-hover:!bg-warning' : '!size-3.5 !bg-primary',
        )}
      />
    </div>
  );
});
