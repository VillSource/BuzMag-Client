import { memo } from 'react';
import { Handle, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  AlertTriangle,
  Bookmark,
  CheckCircle2,
  Clock,
  Copy,
  GitBranch,
  Loader2,
  Play,
  Square,
  Trash2,
  Zap,
} from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { cn } from '@/core/utils/cn';
import type { ActivityStatusKey, ElsaFlowNodeData } from '@/modules/workflows/types/elsa.types';
import {
  formatDurationMs,
  getActivityProp,
  isVariableObject,
  isWrappedInputValue,
} from '@/modules/workflows/utils/flowchart-mapper';

type ElsaActivityFlowNode = Node<ElsaFlowNodeData, 'elsaActivity'>;

const KIND_ACCENT: Record<string, string> = {
  Trigger: 'bg-success/15 text-success border-success/30',
  Task: 'bg-primary/12 text-primary border-primary/25',
  Job: 'bg-warning/15 text-warning border-warning/30',
  Action: 'bg-muted text-muted-foreground border-border',
};

const EXEC_RING: Record<ActivityStatusKey, string> = {
  Completed: 'border-success/75 ring-1 ring-success/25',
  Running: 'border-primary ring-2 ring-primary/35 animate-pulse-ring',
  Faulted: 'border-destructive ring-2 ring-destructive/30',
  Canceled: 'border-warning/70 ring-1 ring-warning/20',
  Pending: 'border-dashed border-border opacity-75',
};

const EXEC_BADGE: Record<ActivityStatusKey, 'success' | 'info' | 'destructive' | 'warning' | 'outline'> = {
  Completed: 'success',
  Running: 'info',
  Faulted: 'destructive',
  Canceled: 'warning',
  Pending: 'outline',
};

function summarizeConfiguredInputs(data: ElsaFlowNodeData): Array<{ key: string; summary: string }> {
  const inputs = data.descriptor?.inputs ?? [];
  const items: Array<{ key: string; summary: string }> = [];

  for (const input of inputs) {
    if (!input.name || input.isBrowsable === false) continue;
    const raw = getActivityProp(data.activity, input.name);
    if (raw === undefined || raw === null || raw === '') continue;

    if (isWrappedInputValue(raw)) {
      const val = raw.expression?.value;
      if (val === undefined || val === null || val === '') continue;
      if (raw.expression?.type === 'Variable') {
        const varLabel = isVariableObject(val) ? val.name || val.id || 'Variable' : String(val);
        items.push({
          key: input.displayName || input.name,
          summary: `$${varLabel}`,
        });
      } else {
        const prefix = raw.expression?.type === 'Input' ? 'in:' : '';
        const formatted = typeof val === 'object' ? JSON.stringify(val) : String(val);
        items.push({
          key: input.displayName || input.name,
          summary: `${prefix}${formatted}`,
        });
      }
    } else if (isVariableObject(raw)) {
      items.push({
        key: input.displayName || input.name,
        summary: `$${raw.name || raw.id || 'Variable'}`,
      });
    } else if (Array.isArray(raw)) {
      items.push({
        key: input.displayName || input.name,
        summary: `${raw.length} item(s)`,
      });
    } else {
      items.push({
        key: input.displayName || input.name,
        summary: String(raw),
      });
    }
    if (items.length >= 2) break;
  }
  return items;
}

export const ElsaActivityNode = memo(function ElsaActivityNode({
  id,
  data,
  selected,
}: NodeProps<ElsaActivityFlowNode>) {
  const { activity, descriptor, outboundPorts, execution, readOnly, onDeleteNode, onCloneNode } = data;
  const kind = descriptor?.kind ?? 'Action';
  const category = descriptor?.category ?? 'Activity';
  const displayTitle =
    activity.metadata?.displayText || descriptor?.displayName || descriptor?.name || activity.type;
  const isStart = Boolean(activity.customProperties?.canStartWorkflow || descriptor?.isStart);
  const isTerminal = Boolean(descriptor?.isTerminal || activity.type === 'Elsa.End' || activity.type === 'Elsa.Finish');
  const previews = summarizeConfiguredInputs(data);

  const execStatus = execution?.status;

  return (
    <div
      className={cn(
        'group relative w-[264px] rounded-xl border bg-card text-card-foreground shadow-soft transition-all',
        execStatus ? EXEC_RING[execStatus] : 'border-border/90 hover:border-primary/50',
        selected && 'border-primary ring-2 ring-primary/35 shadow-float',
      )}
    >
      {/* Target Handle (Left) */}
      <Handle
        id="In"
        type="target"
        position={Position.Left}
        className="!size-3 !border-2 !border-card !bg-muted-foreground transition-colors group-hover:!bg-primary"
      />

      {/* Top Strip */}
      <div className="flex items-center justify-between gap-2 border-b border-border/60 px-3 py-2">
        <div className="flex min-w-0 items-center gap-1.5">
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
          {isStart ? (
            <span
              title="Can start workflow"
              className="inline-flex items-center gap-0.5 rounded bg-success/15 px-1 py-0.5 text-[9px] font-semibold text-success"
            >
              <Play className="size-2.5" />
              Start
            </span>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          {!readOnly && onCloneNode ? (
            <button
              type="button"
              title="Clone activity"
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
              title="Delete activity"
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
                <span className="max-w-[130px] truncate font-mono font-medium text-foreground">
                  {item.summary}
                </span>
              </div>
            ))}
          </div>
        ) : null}
      </div>

      {/* Execution Telemetry Footer (Instance Monitor Mode) */}
      {execution ? (
        <div className="flex items-center justify-between gap-2 border-t border-border/60 bg-muted/25 px-3 py-1.5 text-[10px] text-muted-foreground">
          <span className="inline-flex items-center gap-1 tabular">
            <Clock className="size-3 text-muted-foreground/80" />
            {execution.status === 'Running' ? 'Running…' : formatDurationMs(execution.durationMs)}
          </span>
          <div className="flex items-center gap-1.5">
            {execution.executionCount > 1 ? (
              <span className="rounded bg-muted px-1 py-0.5 font-mono text-[9px] text-foreground tabular">
                ×{execution.executionCount}
              </span>
            ) : null}
            {execution.hasBookmarks ? (
              <span
                title="Waiting on bookmark"
                className="inline-flex items-center gap-0.5 rounded bg-warning/15 px-1 py-0.5 text-[9px] font-medium text-warning"
              >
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
      ) : null}

      {/* Outbound Ports (Right) */}
      {outboundPorts.length > 0 ? (
        <div className="space-y-1 border-t border-border/60 px-3 py-2">
          {outboundPorts.map((port) => (
            <div key={port.name} className="relative flex h-5 items-center justify-end pr-1.5">
              <span className="rounded bg-muted/80 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {port.displayName}
              </span>
              <Handle
                id={port.name}
                type="source"
                position={Position.Right}
                className="!-right-1.5 !size-3 !border-2 !border-card !bg-primary"
              />
            </div>
          ))}
        </div>
      ) : null}
    </div>
  );
});
