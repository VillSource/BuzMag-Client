import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { X } from 'lucide-react';
import { cn } from '@/core/utils/cn';
import type { ElsaFlowEdgeData } from '@/modules/workflows/types/elsa.types';

type ElsaConnectionFlowEdge = Edge<ElsaFlowEdgeData, 'elsaConnection'>;

export const ElsaConnectionEdge = memo(function ElsaConnectionEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  selected,
  data,
  markerEnd,
}: EdgeProps<ElsaConnectionFlowEdge>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 12,
  });

  const portLabel = data?.sourcePort || 'Done';
  const showLabel = portLabel !== 'Done' || selected;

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
          strokeWidth: selected ? 2.25 : data?.isExecuted ? 2 : 1.5,
        }}
      />

      {showLabel ? (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'all',
            }}
            className={cn(
              'nodrag nopan inline-flex items-center gap-1 rounded-full border bg-card px-2 py-0.5 text-[10px] font-medium shadow-xs',
              selected
                ? 'border-primary text-primary'
                : data?.isExecuted
                  ? 'border-success/50 text-success'
                  : 'border-border text-muted-foreground',
            )}
          >
            <span>{portLabel}</span>
            {!data?.readOnly && selected && data?.onDeleteEdge ? (
              <button
                type="button"
                aria-label="Remove connection"
                onClick={(event) => {
                  event.stopPropagation();
                  data.onDeleteEdge?.(id);
                }}
                className="rounded-full p-0.5 text-muted-foreground hover:bg-destructive/15 hover:text-destructive"
              >
                <X className="size-2.5" />
              </button>
            ) : null}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
});
