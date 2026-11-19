import { MarkerType, Position } from '@xyflow/react';
import type { DensityMode } from '@/core/api/contracts';
import type {
  OrgChartDirection,
  OrgChartFlowEdge,
  OrgChartFlowNode,
  OuChartNodeData,
  PositionChartNodeData,
} from '@/modules/organization/types/org-chart.types';
import type {
  CrossOuOverlayEdgeSpec,
  LogicalOuNode,
  LogicalPositionNode,
} from '@/modules/organization/utils/org-chart-graph';

interface BoxSize {
  width: number;
  height: number;
}

interface PlacedInternalNode {
  logical: LogicalPositionNode;
  relX: number;
  relY: number;
  size: BoxSize;
  parentLogicalId: string | null;
}

interface InternalContainerLayout {
  contentWidth: number;
  contentHeight: number;
  placedNodes: PlacedInternalNode[];
}

interface MeasuredOuNode {
  logical: LogicalOuNode;
  size: BoxSize;
  headerHeight: number;
  footerHeight: number;
  internalLayout: InternalContainerLayout;
  subtreeSpan: number;
  children: MeasuredOuNode[];
}

const OUTER_SIBLING_GAP_BASE = 44;
const OUTER_LEVEL_GAP_BASE = 80;
const OUTER_ROOT_GAP_BASE = 104;

const INNER_SIBLING_GAP_BASE = 22;
const INNER_LEVEL_GAP_BASE = 48;
const INNER_GRID_GAP_X_BASE = 20;
const INNER_GRID_GAP_Y_BASE = 20;
const INNER_SECTION_GAP_BASE = 24;

const CONTAINER_PAD_X_BASE = 20;
const CONTAINER_PAD_TOP_BASE = 16;
const CONTAINER_PAD_BOTTOM_BASE = 20;

function getDensityScale(density: DensityMode): number {
  if (density === 'comfortable') return 16 / 14;
  if (density === 'compact') return 12 / 14;
  return 1;
}

function estimatePositionCardSize(posData: PositionChartNodeData, scale: number): BoxSize {
  if (posData.isDottedInstance) {
    return {
      width: Math.round(272 * scale),
      height: Math.round(200 * scale),
    };
  }

  const extraCrossOu = posData.crossOuManager ? 28 : 0;
  const extraDottedChip = posData.dottedLineTarget ? 28 : 0;
  const extraFooter = posData.hasVisibleSubordinates ? 32 : 0;
  const baseHeight = 176 + extraCrossOu + extraDottedChip + extraFooter;

  return {
    width: Math.round(288 * scale),
    height: Math.round(baseHeight * scale),
  };
}

function estimateOuHeaderHeight(data: OuChartNodeData, scale: number): number {
  // Header strip (36) + 2-line name (40) + intlName (16) + manager row (30) + metadata chips (26) + paddings (36)
  const hasIntlName = Boolean(data.intlName && data.intlName !== data.name);
  const base = 168 + (hasIntlName ? 16 : 0);
  return Math.round(base * scale);
}

function estimateCompactOuSize(data: OuChartNodeData, scale: number): { size: BoxSize; footerHeight: number } {
  const hasPreviews = data.containedPositionPreviews.length > 0;
  const hasFooter = (data.containedPositionsCount > 0 && data.showPositions) || data.childOuCount > 0;
  const footerHeight = hasFooter ? Math.round(36 * scale) : 0;
  const headerHeight = estimateOuHeaderHeight(data, scale);
  const previewHeight = hasPreviews ? Math.round(62 * scale) : Math.round(34 * scale);

  return {
    size: {
      width: Math.round(336 * scale),
      height: headerHeight + previewHeight + footerHeight,
    },
    footerHeight,
  };
}

interface MeasuredPosNode {
  logical: LogicalPositionNode;
  size: BoxSize;
  subtreeSpan: number;
  children: MeasuredPosNode[];
}

function layoutPositionTrees(
  roots: readonly LogicalPositionNode[],
  direction: OrgChartDirection,
  scale: number,
): { width: number; height: number; placed: PlacedInternalNode[] } {
  if (roots.length === 0) {
    return { width: 0, height: 0, placed: [] };
  }

  const isLR = direction === 'LR';
  const siblingGap = Math.round(INNER_SIBLING_GAP_BASE * scale);
  const levelGap = Math.round(INNER_LEVEL_GAP_BASE * scale);

  const measure = (logical: LogicalPositionNode): MeasuredPosNode => {
    const size = estimatePositionCardSize(logical.data, scale);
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
  const placed: PlacedInternalNode[] = [];

  const place = (
    node: MeasuredPosNode,
    crossStart: number,
    depthOffset: number,
    parentLogicalId: string | null,
  ): number => {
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
    const relX = isLR ? depthOffset : crossPos;
    const relY = isLR ? crossPos : depthOffset;

    placed.push({
      logical,
      relX,
      relY,
      size,
      parentLogicalId,
    });

    return nodeCrossCenter;
  };

  let rootCursor = 0;
  for (const root of measuredRoots) {
    place(root, rootCursor, 0, null);
    rootCursor += root.subtreeSpan + siblingGap;
  }

  let maxX = 0;
  let maxY = 0;
  for (const item of placed) {
    maxX = Math.max(maxX, item.relX + item.size.width);
    maxY = Math.max(maxY, item.relY + item.size.height);
  }

  return { width: maxX, height: maxY, placed };
}

function layoutFlatGrid(
  flatRoots: readonly LogicalPositionNode[],
  scale: number,
): { width: number; height: number; placed: PlacedInternalNode[] } {
  if (flatRoots.length === 0) {
    return { width: 0, height: 0, placed: [] };
  }

  const gapX = Math.round(INNER_GRID_GAP_X_BASE * scale);
  const gapY = Math.round(INNER_GRID_GAP_Y_BASE * scale);
  const cols = flatRoots.length >= 7 ? 3 : 2;
  const placed: PlacedInternalNode[] = [];

  let rowY = 0;
  let maxWidth = 0;

  for (let i = 0; i < flatRoots.length; i += cols) {
    const rowItems = flatRoots.slice(i, i + cols);
    let colX = 0;
    let rowHeight = 0;

    for (const item of rowItems) {
      const size = estimatePositionCardSize(item.data, scale);
      placed.push({
        logical: item,
        relX: colX,
        relY: rowY,
        size,
        parentLogicalId: null,
      });
      colX += size.width + gapX;
      rowHeight = Math.max(rowHeight, size.height);
    }

    maxWidth = Math.max(maxWidth, Math.max(0, colX - gapX));
    rowY += rowHeight + gapY;
  }

  return {
    width: maxWidth,
    height: Math.max(0, rowY - gapY),
    placed,
  };
}

function layoutInternalPositions(
  internalPositionRoots: readonly LogicalPositionNode[],
  direction: OrgChartDirection,
  scale: number,
): InternalContainerLayout {
  if (internalPositionRoots.length === 0) {
    return { contentWidth: 0, contentHeight: 0, placedNodes: [] };
  }

  const treeRoots = internalPositionRoots.filter((node) => node.children.length > 0);
  const flatLeafRoots = internalPositionRoots.filter((node) => node.children.length === 0);

  if (flatLeafRoots.length < 4) {
    const treeLayout = layoutPositionTrees(internalPositionRoots, direction, scale);
    return {
      contentWidth: treeLayout.width,
      contentHeight: treeLayout.height,
      placedNodes: treeLayout.placed,
    };
  }

  const treeLayout = layoutPositionTrees(treeRoots, direction, scale);
  const gridLayout = layoutFlatGrid(flatLeafRoots, scale);
  const sectionGap = Math.round(INNER_SECTION_GAP_BASE * scale);

  if (treeLayout.placed.length === 0) {
    return {
      contentWidth: gridLayout.width,
      contentHeight: gridLayout.height,
      placedNodes: gridLayout.placed,
    };
  }

  const isLR = direction === 'LR';
  if (isLR) {
    const offsetX = treeLayout.width + sectionGap;
    const shiftedGrid = gridLayout.placed.map((p) => ({
      ...p,
      relX: p.relX + offsetX,
    }));
    return {
      contentWidth: offsetX + gridLayout.width,
      contentHeight: Math.max(treeLayout.height, gridLayout.height),
      placedNodes: [...treeLayout.placed, ...shiftedGrid],
    };
  }

  const offsetY = treeLayout.height + sectionGap;
  const contentWidth = Math.max(treeLayout.width, gridLayout.width);
  const treeCenterShift = Math.max(0, Math.round((contentWidth - treeLayout.width) / 2));
  const gridCenterShift = Math.max(0, Math.round((contentWidth - gridLayout.width) / 2));

  const shiftedTree = treeLayout.placed.map((p) => ({
    ...p,
    relX: p.relX + treeCenterShift,
  }));
  const shiftedGrid = gridLayout.placed.map((p) => ({
    ...p,
    relX: p.relX + gridCenterShift,
    relY: p.relY + offsetY,
  }));

  return {
    contentWidth,
    contentHeight: offsetY + gridLayout.height,
    placedNodes: [...shiftedTree, ...shiftedGrid],
  };
}

export function layoutOrgChartForest(
  roots: readonly LogicalOuNode[],
  crossOuOverlayEdges: readonly CrossOuOverlayEdgeSpec[],
  direction: OrgChartDirection,
  density: DensityMode = 'normal',
): { nodes: OrgChartFlowNode[]; edges: OrgChartFlowEdge[] } {
  if (roots.length === 0) {
    return { nodes: [], edges: [] };
  }

  const scale = getDensityScale(density);
  const siblingGap = Math.round(OUTER_SIBLING_GAP_BASE * scale);
  const levelGap = Math.round(OUTER_LEVEL_GAP_BASE * scale);
  const rootGap = Math.round(OUTER_ROOT_GAP_BASE * scale);
  const padX = Math.round(CONTAINER_PAD_X_BASE * scale);
  const padTop = Math.round(CONTAINER_PAD_TOP_BASE * scale);
  const padBottom = Math.round(CONTAINER_PAD_BOTTOM_BASE * scale);
  const isLR = direction === 'LR';

  const measureOu = (logical: LogicalOuNode): MeasuredOuNode => {
    const children = logical.childOus.map(measureOu);
    const headerHeight = estimateOuHeaderHeight(logical.data, scale);

    let size: BoxSize;
    let footerHeight: number;
    let internalLayout: InternalContainerLayout;

    if (logical.data.isContainerExpanded) {
      internalLayout = layoutInternalPositions(logical.internalPositionRoots, direction, scale);
      const hasFooter =
        (logical.data.containedPositionsCount > 0 && logical.data.showPositions) ||
        logical.data.childOuCount > 0;
      footerHeight = hasFooter ? Math.round(36 * scale) : 0;

      const minWidth = Math.round(360 * scale);
      const containerWidth = Math.max(minWidth, internalLayout.contentWidth + padX * 2);
      const containerHeight =
        headerHeight + padTop + internalLayout.contentHeight + padBottom + footerHeight;

      size = { width: containerWidth, height: containerHeight };
    } else {
      const compact = estimateCompactOuSize(logical.data, scale);
      size = compact.size;
      footerHeight = compact.footerHeight;
      internalLayout = { contentWidth: 0, contentHeight: 0, placedNodes: [] };
    }

    const ownSpan = isLR ? size.height : size.width;
    if (children.length === 0) {
      return {
        logical,
        size,
        headerHeight,
        footerHeight,
        internalLayout,
        subtreeSpan: ownSpan,
        children,
      };
    }

    const childrenSpan =
      children.reduce((sum, child) => sum + child.subtreeSpan, 0) +
      siblingGap * (children.length - 1);

    return {
      logical,
      size,
      headerHeight,
      footerHeight,
      internalLayout,
      subtreeSpan: Math.max(ownSpan, childrenSpan),
      children,
    };
  };

  const measuredRoots = roots.map(measureOu);
  const nodes: OrgChartFlowNode[] = [];
  const edges: OrgChartFlowEdge[] = [];

  const sourcePos = isLR ? Position.Right : Position.Bottom;
  const targetPos = isLR ? Position.Left : Position.Top;

  const placeOu = (
    node: MeasuredOuNode,
    crossStart: number,
    depthOffset: number,
    parentOuId: string | null,
  ): number => {
    const { logical, size, headerHeight, internalLayout, subtreeSpan, children } = node;
    const ownCross = isLR ? size.height : size.width;
    const ownDepth = isLR ? size.width : size.height;

    let nodeCrossCenter = crossStart + subtreeSpan / 2;

    // Pre-calculate child centers so parent OU centers cleanly above its child OUs,
    // while deferring actual child push until after the parent node is emitted (parent-before-child invariant).
    const childPlacements: Array<{ child: MeasuredOuNode; cursor: number }> = [];
    if (children.length > 0) {
      const childrenTotalSpan =
        children.reduce((sum, child) => sum + child.subtreeSpan, 0) +
        siblingGap * (children.length - 1);
      let cursor = crossStart + Math.max(0, (subtreeSpan - childrenTotalSpan) / 2);
      for (const child of children) {
        childPlacements.push({ child, cursor });
        cursor += child.subtreeSpan + siblingGap;
      }
      const first = childPlacements[0];
      const last = childPlacements[childPlacements.length - 1];
      if (first && last) {
        const firstCenter = first.cursor + first.child.subtreeSpan / 2;
        const lastCenter = last.cursor + last.child.subtreeSpan / 2;
        nodeCrossCenter = (firstCenter + lastCenter) / 2;
      }
    }

    const crossPos = Math.round(nodeCrossCenter - ownCross / 2);
    const x = isLR ? depthOffset : crossPos;
    const y = isLR ? crossPos : depthOffset;

    // 1. Emit OU Container Node FIRST (React Flow parent-before-child invariant)
    nodes.push({
      id: logical.id,
      type: 'ouBlock',
      position: { x, y },
      style: { width: size.width, height: size.height },
      zIndex: 0,
      sourcePosition: sourcePos,
      targetPosition: targetPos,
      data: logical.data,
    });

    // 2. Emit Internal Position Nodes & Intra-OU Edges immediately after parent OU
    if (logical.data.isContainerExpanded && internalLayout.placedNodes.length > 0) {
      const horizontalCenterOffset = Math.max(
        padX,
        Math.round((size.width - internalLayout.contentWidth) / 2),
      );
      const verticalTopOffset = headerHeight + padTop;

      // Sort so parent positions appear before child positions (deterministic order)
      for (const item of internalLayout.placedNodes) {
        nodes.push({
          id: item.logical.id,
          type: 'positionNode',
          parentId: logical.id,
          position: {
            x: item.relX + horizontalCenterOffset,
            y: item.relY + verticalTopOffset,
          },
          zIndex: 20,
          sourcePosition: sourcePos,
          targetPosition: targetPos,
          data: item.logical.data,
        });

        if (item.parentLogicalId && item.logical.edgeFromParentKind) {
          const kind = item.logical.edgeFromParentKind;
          edges.push({
            id: `edge:${item.parentLogicalId}->${item.logical.id}:${kind}`,
            source: item.parentLogicalId,
            target: item.logical.id,
            sourceHandle: kind === 'position-dotted' ? 'pos-dotted-out' : 'pos-direct-out',
            targetHandle: 'pos-in',
            type: 'orgEdge',
            zIndex: 10,
            data: {
              edgeKind: kind,
              label: item.logical.edgeFromParentLabel,
              isHighlighted: item.logical.edgeHighlighted,
              isDimmed: item.logical.data.isDimmed,
            },
            markerEnd: {
              type: MarkerType.ArrowClosed,
              width: 14,
              height: 14,
            },
          });
        }
      }
    }

    // 3. Emit Outer OU Hierarchy Edge
    if (parentOuId && logical.edgeFromParentKind) {
      edges.push({
        id: `edge:${parentOuId}->${logical.id}:ou-hierarchy`,
        source: parentOuId,
        target: logical.id,
        sourceHandle: 'ou-children',
        targetHandle: 'ou-parent',
        type: 'orgEdge',
        zIndex: 5,
        data: {
          edgeKind: 'ou-hierarchy',
          isHighlighted: logical.edgeHighlighted,
          isDimmed: logical.data.isDimmed,
        },
      });
    }

    // 4. Recurse into Child OUs
    for (const item of childPlacements) {
      placeOu(item.child, item.cursor, depthOffset + ownDepth + levelGap, logical.id);
    }

    return nodeCrossCenter;
  };

  let rootCursor = 0;
  for (const root of measuredRoots) {
    placeOu(root, rootCursor, 0, null);
    rootCursor += root.subtreeSpan + rootGap;
  }

  // 5. Emit Active Cross-OU Overlay Edges (zIndex: 30, above containers)
  for (const overlay of crossOuOverlayEdges) {
    edges.push({
      id: overlay.id,
      source: overlay.sourceNodeId,
      target: overlay.targetNodeId,
      sourceHandle: 'pos-direct-out',
      targetHandle: 'pos-in',
      type: 'orgEdge',
      zIndex: 30,
      animated: true,
      data: {
        edgeKind: 'position-cross-ou',
        label: overlay.label,
        isHighlighted: true,
        isDimmed: false,
      },
      markerEnd: {
        type: MarkerType.ArrowClosed,
        width: 14,
        height: 14,
      },
    });
  }

  return { nodes, edges };
}
