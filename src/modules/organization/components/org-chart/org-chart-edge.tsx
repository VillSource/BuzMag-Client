import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  type Edge,
  type EdgeProps,
} from '@xyflow/react';
import { cn } from '@/core/utils/cn';
import type { OrgChartEdgeData } from '@/modules/organization/types/org-chart.types';

type OrgChartFlowEdgeType = Edge<OrgChartEdgeData, 'orgEdge'>;

export const OrgChartEdge = memo(function OrgChartEdge({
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
}: EdgeProps<OrgChartFlowEdgeType>) {
  const [edgePath, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 12,
  });

  const kind = data?.edgeKind ?? 'ou-hierarchy';
  const highlighted = Boolean(selected || data?.isHighlighted);

  let stroke = 'var(--border)';
  let strokeWidth = 1.75;
  let strokeDasharray: string | undefined;

  if (kind === 'ou-hierarchy') {
    stroke = highlighted
      ? 'var(--primary)'
      : 'color-mix(in oklab, var(--foreground) 28%, transparent)';
    strokeWidth = highlighted ? 2.25 : 2;
  } else if (kind === 'ou-to-position') {
    stroke = highlighted
      ? 'var(--primary)'
      : 'color-mix(in oklab, var(--muted-foreground) 55%, transparent)';
    strokeWidth = highlighted ? 2 : 1.5;
  } else if (kind === 'position-primary') {
    stroke = highlighted
      ? 'var(--primary)'
      : 'color-mix(in oklab, var(--primary) 72%, transparent)';
    strokeWidth = highlighted ? 2.25 : 1.75;
  } else if (kind === 'position-dotted') {
    stroke = highlighted
      ? 'var(--primary)'
      : 'color-mix(in oklab, var(--primary) 82%, transparent)';
    strokeWidth = highlighted ? 2.25 : 1.75;
    strokeDasharray = '6 4';
  }

  return (
    <>
      <BaseEdge
        id={id}
        path={edgePath}
        markerEnd={markerEnd}
        style={{
          stroke,
          strokeWidth,
          strokeDasharray,
        }}
      />
      {kind === 'position-dotted' ? (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'none',
            }}
            className={cn(
              'rounded-full border border-dashed bg-card px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide shadow-xs',
              highlighted
                ? 'border-primary text-primary'
                : 'border-primary/50 text-primary',
            )}
          >
            {data?.label ?? 'Dotted'}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
});
