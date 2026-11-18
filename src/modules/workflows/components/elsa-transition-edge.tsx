import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { RefreshCw, X, Zap } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import type { ElsaTransitionEdgeData } from '@/modules/workflows/types/elsa.types';
import { getActivityProp, isWrappedInputValue } from '@/modules/workflows/utils/flowchart-mapper';

type ElsaTransitionFlowEdge = Edge<ElsaTransitionEdgeData, 'elsaTransition'>;

function formatTriggerLabel(data?: ElsaTransitionEdgeData): {
  isAuto: boolean;
  label: string;
} {
  const tr = data?.transition;
  if (!tr) return { isAuto: true, label: 'Auto' };
  if (!tr.trigger) {
    return {
      isAuto: true,
      label: tr.displayName?.trim() || 'Auto',
    };
  }

  const eventProp = getActivityProp(tr.trigger, 'eventName');
  let eventName = '';
  if (isWrappedInputValue(eventProp) && typeof eventProp.expression?.value === 'string') {
    eventName = eventProp.expression.value.trim();
  } else if (typeof eventProp === 'string') {
    eventName = eventProp.trim();
  }

  const fallback =
    tr.displayName?.trim() ||
    tr.trigger.metadata?.displayText ||
    tr.trigger.type.split('.').pop() ||
    'Trigger';
  return {
    isAuto: false,
    label: eventName || fallback,
  };
}

export const ElsaTransitionEdge = memo(function ElsaTransitionEdge({
  id,
  source,
  target,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
  markerEnd,
}: EdgeProps<ElsaTransitionFlowEdge>) {
  const parallelCount = data?.parallelCount ?? 1;
  const parallelIndex = data?.parallelIndex ?? 0;

  let edgePath = '';
  let labelX = (sourceX + targetX) / 2;
  let labelY = (sourceY + targetY) / 2;

  if (source === target) {
    // Self-loop arc above the state card
    const loopLift = 72 + parallelIndex * 36;
    edgePath = `M ${sourceX} ${sourceY} C ${sourceX + 75} ${sourceY - loopLift}, ${targetX - 75} ${targetY - loopLift}, ${targetX} ${targetY}`;
    labelX = (sourceX + targetX) / 2;
    labelY = Math.min(sourceY, targetY) - loopLift * 0.72;
  } else {
    const spreadOffset =
      parallelCount > 1 ? (parallelIndex - (parallelCount - 1) / 2) * 44 : 0;
    const dx = targetX - sourceX;
    const dy = targetY - sourceY;
    const isBackward = dx < -24;

    if (spreadOffset !== 0 || isBackward) {
      const arcBend = isBackward
        ? (parallelIndex % 2 === 0 ? -90 : 90) + spreadOffset
        : spreadOffset;
      const cx1 = sourceX + Math.max(60, Math.abs(dx) * 0.35);
      const cy1 = sourceY + arcBend;
      const cx2 = targetX - Math.max(60, Math.abs(dx) * 0.35);
      const cy2 = targetY + arcBend;
      edgePath = `M ${sourceX} ${sourceY} C ${cx1} ${cy1}, ${cx2} ${cy2}, ${targetX} ${targetY}`;
      labelX = (sourceX + targetX) / 2;
      labelY = (sourceY + targetY) / 2 + arcBend * 0.72 + dy * 0;
    } else {
      const [path, lx, ly] = getBezierPath({
        sourceX,
        sourceY,
        sourcePosition,
        targetX,
        targetY,
        targetPosition,
        curvature: 0.3,
      });
      edgePath = path;
      labelX = lx;
      labelY = ly;
    }
  }

  const triggerInfo = formatTriggerLabel(data);
  const hasGuard = Boolean(
    data?.transition?.condition &&
      data.transition.condition.value !== undefined &&
      data.transition.condition.value !== null &&
      String(data.transition.condition.value).trim() !== '',
  );
  const hasAction = Boolean(data?.transition?.action);
  const orderIndex = data?.orderIndex ?? 0;

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke: selected
            ? 'var(--primary)'
            : data?.isExecuted
              ? 'var(--success)'
              : 'var(--xy-edge-stroke)',
          strokeWidth: selected ? 2.4 : data?.isExecuted ? 2.1 : 1.6,
          strokeDasharray: triggerInfo.isAuto ? '5 3' : undefined,
        }}
      />

      <EdgeLabelRenderer>
        <div
          style={{
            position: 'absolute',
            transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
            pointerEvents: 'all',
          }}
          onClick={(event) => {
            event.stopPropagation();
            data?.onSelectTransition?.(id);
          }}
          className={cn(
            'nodrag nopan inline-flex cursor-pointer items-center gap-1 rounded-full border bg-card px-2 py-0.5 text-[10px] font-medium shadow-xs transition-all',
            selected
              ? 'border-primary ring-2 ring-primary/25 text-primary'
              : data?.isExecuted
                ? 'border-success/55 text-success'
                : 'border-border text-foreground hover:border-primary/60',
          )}
        >
          <span className="font-mono text-[9px] text-muted-foreground tabular">
            #{orderIndex + 1}
          </span>
          {triggerInfo.isAuto ? (
            <RefreshCw className="size-2.5 text-info" />
          ) : (
            <Zap className="size-2.5 text-warning" />
          )}
          <span className="max-w-[130px] truncate">{triggerInfo.label}</span>
          {hasGuard ? (
            <span className="rounded bg-warning/15 px-1 text-[9px] font-semibold text-warning">
              if
            </span>
          ) : null}
          {hasAction ? (
            <span className="rounded bg-primary/12 px-1 text-[9px] font-semibold text-primary">
              +act
            </span>
          ) : null}
          {!data?.readOnly && selected && data?.onDeleteTransition ? (
            <button
              type="button"
              aria-label="Remove transition"
              onClick={(event) => {
                event.stopPropagation();
                data.onDeleteTransition?.(id);
              }}
              className="rounded-full p-0.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
            >
              <X className="size-2.5" />
            </button>
          ) : null}
        </div>
      </EdgeLabelRenderer>
    </>
  );
});
