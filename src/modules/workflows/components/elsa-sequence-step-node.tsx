import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Bookmark,
  CheckCircle2,
  Clock,
  Copy,
  GitBranch,
  Loader2,
  Play,
  Plus,
  Square,
  Trash2,
  Zap,
} from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { cn } from '@/core/utils/cn';
import type { ElsaSequenceStepNodeData } from '@/modules/workflows/types/elsa.types';
import { formatDurationMs } from '@/modules/workflows/utils/flowchart-mapper';
import {
  EXEC_BADGE,
  EXEC_RING,
  KIND_ACCENT,
  summarizeActivityInputs,
} from '@/modules/workflows/utils/workflow-node-helpers';

type ElsaSequenceStepFlowNode = Node<ElsaSequenceStepNodeData, 'elsaSequenceStep'>;

export const ElsaSequenceStepNode = memo(function ElsaSequenceStepNode({
  id,
  data,
  selected,
}: NodeProps<ElsaSequenceStepFlowNode>) {
  const {
    activity,
    descriptor,
    execution,
    readOnly,
    stepIndex,
    totalSteps,
    onMoveStep,
    onInsertAfter,
    onDeleteNode,
    onCloneNode,
  } = data;

  const kind = descriptor?.kind ?? 'Action';
  const category = descriptor?.category ?? 'Step';
  const displayTitle =
    activity.metadata?.displayText || descriptor?.displayName || descriptor?.name || activity.type;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex >= totalSteps - 1;
  const isTerminal = Boolean(
    descriptor?.isTerminal || activity.type === 'Elsa.End' || activity.type === 'Elsa.Finish',
  );
  const previews = summarizeActivityInputs(activity, descriptor);
  const execStatus = execution?.status;

  return (
    <div
      className={cn(
        'group relative w-[320px] rounded-xl border bg-card text-card-foreground shadow-soft transition-all',
        execStatus ? EXEC_RING[execStatus] : 'border-border/90 hover:border-primary/50',
        selected && 'border-primary ring-2 ring-primary/35 shadow-float',
      )}
    >
      {/* Top Target Handle */}
      <Handle
        id="Prev"
        type="target"
        position={Position.Top}
        className="!size-3 !border-2 !border-card !bg-muted-foreground transition-colors group-hover:!bg-primary"
      />

      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
          <Badge variant="default" className="shrink-0 px-1.5 py-0 font-mono text-[10px] tabular">
            #{stepIndex + 1}
          </Badge>
          <span
            className={cn(
              'inline-flex shrink-0 items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-semibold',
              KIND_ACCENT[kind] ?? KIND_ACCENT.Action,
            )}
          >
            {kind === 'Trigger' ? (
              <Zap className="size-2.5" />
            ) : isTerminal ? (
              <Square className="size-2.5" />
            ) : (
              <GitBranch className="size-2.5" />
            )}
            {category}
          </span>
          {isFirst ? (
            <span className="inline-flex items-center gap-0.5 rounded bg-success/15 px-1 py-0.5 text-[9px] font-semibold text-success">
              <Play className="size-2.5" />
              First
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {!readOnly && onMoveStep ? (
            <>
              <button
                type="button"
                title="Move step up"
                aria-label={`Move ${activity.name || displayTitle} up`}
                disabled={isFirst}
                onClick={(event) => {
                  event.stopPropagation();
                  onMoveStep(id, 'up');
                }}
                className="nodrag rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                <ArrowUp className="size-3.5" />
              </button>
              <button
                type="button"
                title="Move step down"
                aria-label={`Move ${activity.name || displayTitle} down`}
                disabled={isLast}
                onClick={(event) => {
                  event.stopPropagation();
                  onMoveStep(id, 'down');
                }}
                className="nodrag rounded p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-30"
              >
                <ArrowDown className="size-3.5" />
              </button>
            </>
          ) : null}

          {!readOnly && onCloneNode ? (
            <button
              type="button"
              title="Duplicate step"
              aria-label={`Clone ${activity.name || displayTitle}`}
              onClick={(event) => {
                event.stopPropagation();
                onCloneNode(id);
              }}
              className="nodrag rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-primary/10 hover:text-primary group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Copy className="size-3.5" />
            </button>
          ) : null}

          {!readOnly && onDeleteNode ? (
            <button
              type="button"
              title="Remove step"
              aria-label={`Delete ${activity.name || displayTitle}`}
              onClick={(event) => {
                event.stopPropagation();
                onDeleteNode(id);
              }}
              className="nodrag rounded p-1 text-muted-foreground opacity-0 transition-opacity hover:bg-destructive/10 hover:text-destructive group-hover:opacity-100 focus-visible:opacity-100"
            >
              <Trash2 className="size-3.5" />
            </button>
          ) : null}
        </div>

        {execution ? (
          <Badge variant={EXEC_BADGE[execution.status]} className="shrink-0 gap-1 px-1.5 py-0 text-[10px]">
            {execution.status === 'Running' ? <Loader2 className="size-2.5 animate-spin" /> : null}
            {execution.status === 'Completed' ? <CheckCircle2 className="size-2.5" /> : null}
            {execution.status === 'Faulted' ? <AlertTriangle className="size-2.5" /> : null}
            {execution.status}
          </Badge>
        ) : null}
      </div>

      {/* Body */}
      <div className="space-y-1.5 px-3 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-xs font-semibold text-foreground">{displayTitle}</p>
          <p className="truncate font-mono text-[10px] text-muted-foreground">
            {activity.name || activity.id} · {activity.type.split('.').pop()}
          </p>
        </div>

        {previews.length > 0 ? (
          <div className="space-y-1 rounded-lg bg-muted/45 px-2 py-1.5">
            {previews.map((item) => (
              <div key={item.key} className="flex items-center justify-between gap-2 text-[10px]">
                <span className="truncate text-muted-foreground">{item.key}</span>
                <span className="max-w-[165px] truncate font-mono font-medium text-foreground">
                  {item.summary}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Execution Telemetry Footer OR Insert Step Action */}
      {execution ? (
        <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/25 px-3 py-1.5 text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 tabular">
            <Clock className="size-3 text-muted-foreground/80" />
            {execution.status === 'Running' ? 'Running…' : formatDurationMs(execution.durationMs)}
          </span>
          <div className="flex items-center gap-1.5">
            {execution.hasBookmarks ? (
              <span className="inline-flex items-center gap-0.5 rounded bg-warning/15 px-1 py-0.5 text-[9px] font-medium text-warning">
                <Bookmark className="size-2.5" />
                Wait
              </span>
            ) : null}
            {execution.faultCount > 0 ? (
              <span className="inline-flex items-center gap-0.5 rounded bg-destructive/15 px-1 py-0.5 text-[9px] font-medium text-destructive tabular">
                {execution.faultCount} fault
              </span>
            ) : null}
          </div>
        </div>
      ) : !readOnly && onInsertAfter ? (
        <button
          type="button"
          onClick={(event) => {
            event.stopPropagation();
            onInsertAfter(stepIndex + 1);
          }}
          className="nodrag flex w-full items-center justify-center gap-1 rounded-b-xl border-t border-border/60 bg-muted/25 px-3 py-1.5 text-[10px] font-medium text-muted-foreground transition-colors hover:bg-primary/10 hover:text-primary"
        >
          <Plus className="size-3" />
          Insert step after #{stepIndex + 1}
        </button>
      ) : null}

      {/* Bottom Source Handle */}
      <Handle
        id="Next"
        type="source"
        position={Position.Bottom}
        className="!size-3 !border-2 !border-card !bg-primary"
      />
    </div>
  );
});
