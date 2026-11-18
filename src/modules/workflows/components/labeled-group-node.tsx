import { memo } from 'react';
import { Handle, NodeResizer, Position, type Node, type NodeProps } from '@xyflow/react';
import {
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  GitBranch,
  Layers,
  Loader2,
  Play,
  Repeat,
  Trash2,
} from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { cn } from '@/core/utils/cn';
import type { ActivityStatusKey, ElsaGroupNodeData } from '@/modules/workflows/types/elsa.types';
import { formatDurationMs } from '@/modules/workflows/utils/flowchart-mapper';

type ElsaLabeledGroupFlowNode = Node<ElsaGroupNodeData, 'labeledGroup'>;

const EXEC_RING: Record<ActivityStatusKey, string> = {
  Completed: 'border-success/70 ring-1 ring-success/20',
  Running: 'border-primary ring-2 ring-primary/35',
  Faulted: 'border-destructive ring-2 ring-destructive/30',
  Canceled: 'border-warning/70 ring-1 ring-warning/20',
  Pending: 'border-dashed border-border opacity-85',
};

const EXEC_BADGE: Record<ActivityStatusKey, 'success' | 'info' | 'destructive' | 'warning' | 'outline'> = {
  Completed: 'success',
  Running: 'info',
  Faulted: 'destructive',
  Canceled: 'warning',
  Pending: 'outline',
};

function ContainerKindIcon({ type }: { type: string }) {
  if (type === 'Elsa.For' || type === 'Elsa.ForEach' || type === 'Elsa.While' || type === 'Elsa.ParallelForEach') {
    return <Repeat className="size-3.5 shrink-0 text-primary" />;
  }
  if (type === 'Elsa.If' || type === 'Elsa.Switch') {
    return <GitBranch className="size-3.5 shrink-0 text-warning" />;
  }
  return <Layers className="size-3.5 shrink-0 text-primary" />;
}

export const LabeledGroupNode = memo(function LabeledGroupNode({
  id,
  data,
  selected,
}: NodeProps<ElsaLabeledGroupFlowNode>) {
  const {
    activity,
    descriptor,
    outboundPorts,
    execution,
    readOnly,
    isSlot,
    slotLabel,
    childCount,
    collapsed,
    onToggleCollapse,
    onDeleteNode,
    onCloneNode,
    onResizeGroup,
  } = data;

  const displayTitle = isSlot
    ? slotLabel || 'Branch'
    : activity.metadata?.displayText || descriptor?.displayName || descriptor?.name || activity.type;
  const isStart = !isSlot && Boolean(activity.customProperties?.canStartWorkflow || descriptor?.isStart);
  const execStatus = !isSlot ? execution?.status : undefined;

  if (isSlot) {
    return (
      <div
        className={cn(
          'flex h-full w-full flex-col rounded-xl border border-dashed border-border/85 bg-muted/25 text-card-foreground',
        )}
      >
        <div className="flex h-8 shrink-0 items-center justify-between gap-2 rounded-t-xl border-b border-border/60 bg-muted/55 px-3">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {displayTitle}
          </span>
          <Badge variant="outline" className="px-1.5 py-0 text-[9px] tabular">
            {childCount} {childCount === 1 ? 'step' : 'steps'}
          </Badge>
        </div>
        <div className="flex flex-1 items-center justify-center p-3">
          {childCount === 0 ? (
            <span className="pointer-events-none text-[11px] text-muted-foreground/75">
              Drop activities into {displayTitle}
            </span>
          ) : null}
        </div>
      </div>
    );
  }

  return (
    <div
      className={cn(
        'group relative flex h-full w-full flex-col rounded-xl border bg-card/55 text-card-foreground shadow-soft backdrop-blur-[2px] transition-colors',
        execStatus ? EXEC_RING[execStatus] : 'border-border/90 hover:border-primary/50',
        selected && 'border-primary ring-2 ring-primary/30 shadow-float',
      )}
    >
      <NodeResizer
        isVisible={Boolean(selected && !readOnly && !collapsed)}
        minWidth={340}
        minHeight={190}
        lineClassName="!border-primary/70"
        handleClassName="!size-2.5 !rounded-sm !border-2 !border-card !bg-primary"
        onResizeEnd={(_event, params) => {
          onResizeGroup?.(id, { width: params.width, height: params.height });
        }}
      />

      {/* Target Handle (Left, aligned to group header) */}
      <Handle
        id="In"
        type="target"
        position={Position.Left}
        style={{ top: 22 }}
        className="!size-3 !border-2 !border-card !bg-muted-foreground transition-colors group-hover:!bg-primary"
      />

      {/* Single Outbound Flow Handle (Right, aligned symmetrically to header) */}
      {outboundPorts.length === 1 ? (
        <Handle
          id={outboundPorts[0].name}
          type="source"
          position={Position.Right}
          style={{ top: 22 }}
          className="!size-3 !border-2 !border-card !bg-primary"
        />
      ) : null}

      {/* Labeled Group Header */}
      <div className="flex h-11 shrink-0 items-center justify-between gap-2 rounded-t-xl border-b border-border/70 bg-muted/75 px-3">
        <div className="flex min-w-0 items-center gap-1.5">
          {onToggleCollapse ? (
            <button
              type="button"
              aria-label={collapsed ? `Expand ${displayTitle}` : `Collapse ${displayTitle}`}
              onClick={(event) => {
                event.stopPropagation();
                onToggleCollapse(id);
              }}
              className="nodrag rounded p-0.5 text-muted-foreground transition-colors hover:bg-background/80 hover:text-foreground"
            >
              {collapsed ? (
                <ChevronRight className="size-3.5" />
              ) : (
                <ChevronDown className="size-3.5" />
              )}
            </button>
          ) : null}

          <ContainerKindIcon type={activity.type} />

          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-xs font-semibold text-foreground">{displayTitle}</span>
              {isStart ? (
                <span className="inline-flex items-center gap-0.5 rounded bg-success/15 px-1 py-0.5 text-[9px] font-semibold text-success">
                  <Play className="size-2.5" />
                  Start
                </span>
              ) : null}
            </div>
            <p className="truncate font-mono text-[10px] leading-none text-muted-foreground">
              {activity.name || activity.id} · {activity.type.split('.').pop()}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Badge variant="outline" className="bg-card/80 px-1.5 py-0 text-[9px] tabular">
            {childCount} {childCount === 1 ? 'node' : 'nodes'}
          </Badge>

          {execution ? (
            <Badge variant={EXEC_BADGE[execution.status]} className="gap-1 px-1.5 py-0 text-[10px]">
              {execution.status === 'Running' ? <Loader2 className="size-2.5 animate-spin" /> : null}
              {execution.status === 'Completed' ? <CheckCircle2 className="size-2.5" /> : null}
              {execution.status === 'Faulted' ? <AlertTriangle className="size-2.5" /> : null}
              {execution.status}
            </Badge>
          ) : null}

          {!readOnly && onCloneNode ? (
            <button
              type="button"
              title="Clone container"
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
              title="Delete container"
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

          {/* Single Outbound Flow Port Badge on Header */}
          {outboundPorts.length === 1 ? (
            <span className="rounded bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              {outboundPorts[0].displayName}
            </span>
          ) : null}
        </div>
      </div>

      {/* Multiple Outbound Flow Ports Strip if container exposes >1 Flow port */}
      {outboundPorts.length > 1 ? (
        <div className="flex shrink-0 flex-col items-end gap-1 border-b border-border/50 bg-muted/30 px-3 py-1.5">
          {outboundPorts.map((port) => (
            <div key={port.name} className="relative flex h-5 items-center justify-end pr-1.5">
              <span className="rounded bg-card px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                {port.displayName}
              </span>
              <Handle
                id={port.name}
                type="source"
                position={Position.Right}
                style={{ right: -18 }}
                className="!size-3 !border-2 !border-card !bg-primary"
              />
            </div>
          ))}
        </div>
      ) : null}

      {/* Nested Subflow Container Body */}
      <div className="flex min-h-0 flex-1 flex-col justify-between p-3">
        {collapsed ? (
          <div className="flex flex-1 items-center justify-between text-[11px] text-muted-foreground">
            <span>Collapsed sub-flow ({childCount} nested activities)</span>
            {execution ? (
              <span className="inline-flex items-center gap-1 tabular">
                <Clock className="size-3" />
                {formatDurationMs(execution.durationMs)}
              </span>
            ) : null}
          </div>
        ) : childCount === 0 ? (
          <div className="flex flex-1 items-center justify-center rounded-lg border border-dashed border-border/70 bg-background/35 p-4 text-center">
            <p className="pointer-events-none text-[11px] text-muted-foreground">
              Drag activities from the palette into <strong className="text-foreground">{displayTitle}</strong>
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
});
