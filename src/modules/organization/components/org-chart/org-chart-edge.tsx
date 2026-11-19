import { memo } from 'react';
import {
  BaseEdge,
  EdgeLabelRenderer,
  getBezierPath,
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
  const kind = data?.edgeKind ?? 'ou-hierarchy';
  const highlighted = Boolean(selected || data?.isHighlighted);
  const dimmed = Boolean(data?.isDimmed && !highlighted);

  const [edgePath, labelX, labelY] =
    kind === 'position-cross-ou'
      ? getBezierPath({
          sourceX,
          sourceY,
          sourcePosition,
          targetX,
          targetY,
          targetPosition,
        })
      : getSmoothStepPath({
          sourceX,
          sourceY,
          sourcePosition,
          targetX,
          targetY,
          targetPosition,
          borderRadius: 12,
        });

  let stroke = 'var(--border)';
  let strokeWidth = 1.75;
  let strokeDasharray: string | undefined;

  if (kind === 'ou-hierarchy') {
    stroke = highlighted
      ? 'var(--primary)'
      : 'color-mix(in oklab, var(--foreground) 28%, transparent)';
    strokeWidth = highlighted ? 2.25 : 2;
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
  } else if (kind === 'position-cross-ou') {
    stroke = 'var(--primary)';
    strokeWidth = 2;
    strokeDasharray = '4 4';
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
          opacity: dimmed ? 0.22 : 1,
          transition: 'opacity 150ms ease, stroke 150ms ease',
        }}
      />
      {kind === 'position-dotted' || kind === 'position-cross-ou' ? (
        <EdgeLabelRenderer>
          <div
            style={{
              position: 'absolute',
              transform: `translate(-50%, -50%) translate(${labelX}px,${labelY}px)`,
              pointerEvents: 'none',
              opacity: dimmed ? 0.25 : 1,
            }}
            className={cn(
              'rounded-full border border-dashed bg-card px-2 py-0.5 text-[9px] font-semibold uppercase tracking-wide shadow-xs transition-opacity',
              highlighted
                ? 'border-primary text-primary'
                : 'border-primary/50 text-primary',
            )}
          >
            {data?.label ?? (kind === 'position-cross-ou' ? 'Cross-OU' : 'Dotted')}
          </div>
        </EdgeLabelRenderer>
      ) : null}
    </>
  );
});
