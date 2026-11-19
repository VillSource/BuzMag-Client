import { MarkerType, Position } from '@xyflow/react';
import type { DensityMode } from '@/core/api/contracts';
import type {
  OrgChartDirection,
  OrgChartFlowEdge,
  OrgChartFlowNode,
  OuChartNodeData,
  PositionChartNodeData,
} from '@/modules/organization/types/org-chart.types';
import type { LogicalChartNode } from '@/modules/organization/utils/org-chart-graph';

interface BoxSize {
  width: number;
  height: number;
}

interface MeasuredNode {
  logical: LogicalChartNode;
  size: BoxSize;
  subtreeSpan: number;
  children: MeasuredNode[];
}

const SIBLING_GAP_BASE = 32;
const LEVEL_GAP_BASE = 68;
const ROOT_GAP_BASE = 92;

function getDensityScale(density: DensityMode): number {
  if (density === 'comfortable') return 16 / 14;
  if (density === 'compact') return 12 / 14;
  return 1;
}

function estimateNodeSize(logical: LogicalChartNode, scale: number): BoxSize {
  if (logical.nodeType === 'ouBlock') {
    const data = logical.data as OuChartNodeData;
    const hasPreviews = data.containedPositionPreviews.length > 0;
    const hasFooter = data.containedPositionsCount > 0 || data.childOuCount > 0;
    const baseHeight = 166 + (hasPreviews ? 66 : 0) + (hasFooter ? 36 : 0);
    return {
      width: Math.round(315 * scale),
      height: Math.round(baseHeight * scale),
    };
  }

  const posData = logical.data as PositionChartNodeData;
  if (posData.isDottedInstance) {
    return {
      width: Math.round(259 * scale),
      height: Math.round(188 * scale),
    };
  }

  const extraDottedChip = posData.dottedLineTarget ? 28 : 0;
  const extraFooter = posData.hasVisibleSubordinates ? 32 : 0;
  const baseHeight = 164 + extraDottedChip + extraFooter;
  return {
    width: Math.round(273 * scale),
    height: Math.round(baseHeight * scale),
  };
}

function getSourceHandleId(edgeKind: NonNullable<LogicalChartNode['edgeFromParentKind']>): string {
  switch (edgeKind) {
    case 'ou-hierarchy':
    case 'ou-to-position':
      return 'ou-children';
    case 'position-primary':
      return 'pos-direct-out';
    case 'position-dotted':
      return 'pos-dotted-out';
  }
}

function getTargetHandleId(edgeKind: NonNullable<LogicalChartNode['edgeFromParentKind']>): string {
  switch (edgeKind) {
    case 'ou-hierarchy':
      return 'ou-parent';
    case 'ou-to-position':
    case 'position-primary':
    case 'position-dotted':
      return 'pos-in';
  }
}

export function layoutOrgChartForest(
  roots: readonly LogicalChartNode[],
  direction: OrgChartDirection,
  density: DensityMode = 'normal',
): { nodes: OrgChartFlowNode[]; edges: OrgChartFlowEdge[] } {
  if (roots.length === 0) {
    return { nodes: [], edges: [] };
  }

  const scale = getDensityScale(density);
  const siblingGap = Math.round(SIBLING_GAP_BASE * scale);
  const levelGap = Math.round(LEVEL_GAP_BASE * scale);
  const rootGap = Math.round(ROOT_GAP_BASE * scale);
  const isLR = direction === 'LR';

  const measure = (logical: LogicalChartNode): MeasuredNode => {
    const size = estimateNodeSize(logical, scale);
    const children = logical.children.map(measure);
    const ownSpan = isLR ? size.height : size.width;

    if (children.length === 0) {
      return { logical, size, subtreeSpan: ownSpan, children };
    }

    const childrenSpan =
      children.reduce((sum, child) => sum + child.subtreeSpan, 0) +
      siblingGap * (children.length - 1);

    return {
      logical,
      size,
      subtreeSpan: Math.max(ownSpan, childrenSpan),
      children,
    };
  };

  const measuredRoots = roots.map(measure);
  const nodes: OrgChartFlowNode[] = [];
  const edges: OrgChartFlowEdge[] = [];

  const sourcePos = isLR ? Position.Right : Position.Bottom;
  const targetPos = isLR ? Position.Left : Position.Top;

  const place = (
    node: MeasuredNode,
    crossStart: number,
    depthOffset: number,
    parentLogicalId: string | null,
  ) => {
    const { logical, size, subtreeSpan, children } = node;
    const ownCross = isLR ? size.height : size.width;
    const ownDepth = isLR ? size.width : size.height;

    let nodeCrossCenter = crossStart + subtreeSpan / 2;

    if (children.length > 0) {
      const childrenTotalSpan =
        children.reduce((sum, child) => sum + child.subtreeSpan, 0) +
        siblingGap * (children.length - 1);
      let cursor = crossStart + Math.max(0, (subtreeSpan - childrenTotalSpan) / 2);
      const childCenters: number[] = [];

      for (const child of children) {
        const childCenter = place(
          child,
          cursor,
          depthOffset + ownDepth + levelGap,
          logical.id,
        );
        childCenters.push(childCenter);
        cursor += child.subtreeSpan + siblingGap;
      }

      const firstCenter = childCenters[0];
      const lastCenter = childCenters[childCenters.length - 1];
      if (firstCenter !== undefined && lastCenter !== undefined) {
        nodeCrossCenter = (firstCenter + lastCenter) / 2;
      }
    }

    const crossPos = Math.round(nodeCrossCenter - ownCross / 2);
    const x = isLR ? depthOffset : crossPos;
    const y = isLR ? crossPos : depthOffset;

    if (logical.nodeType === 'ouBlock') {
      nodes.push({
        id: logical.id,
        type: 'ouBlock',
        position: { x, y },
        sourcePosition: sourcePos,
        targetPosition: targetPos,
        data: logical.data as OuChartNodeData,
      });
    } else {
      nodes.push({
        id: logical.id,
        type: 'positionNode',
        position: { x, y },
        sourcePosition: sourcePos,
        targetPosition: targetPos,
        data: logical.data as PositionChartNodeData,
      });
    }

    if (parentLogicalId && logical.edgeFromParentKind) {
      const kind = logical.edgeFromParentKind;
      edges.push({
        id: `edge:${parentLogicalId}->${logical.id}:${kind}`,
        source: parentLogicalId,
        target: logical.id,
        sourceHandle: getSourceHandleId(kind),
        targetHandle: getTargetHandleId(kind),
        type: 'orgEdge',
        data: {
          edgeKind: kind,
          label: logical.edgeFromParentLabel,
          isHighlighted: logical.edgeHighlighted,
        },
        markerEnd:
          kind === 'position-primary' || kind === 'position-dotted'
            ? {
                type: MarkerType.ArrowClosed,
                width: 14,
                height: 14,
              }
            : undefined,
      });
    }

    return nodeCrossCenter;
  };

  let rootCursor = 0;
  for (const root of measuredRoots) {
    place(root, rootCursor, 0, null);
    rootCursor += root.subtreeSpan + rootGap;
  }

  return { nodes, edges };
}
