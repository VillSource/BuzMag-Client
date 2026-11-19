import type { CostCenterSummaryResponse } from '@/core/api/generated/types/CostCenterSummaryResponse';
import type { OrganizationTreeNodeResponse } from '@/core/api/generated/types/OrganizationTreeNodeResponse';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { PositionDetailResponse } from '@/core/api/generated/types/PositionDetailResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import type { PositionVacancyResponse } from '@/core/api/generated/types/PositionVacancyResponse';
import type {
  EmployeeAssignmentPlaceholderData,
  OrgChartDirection,
  OrgChartEdgeKind,
  OuChartNodeData,
  OuContainedPositionPreview,
  PositionChartNodeData,
} from '@/modules/organization/types/org-chart.types';

export interface LogicalChartNode {
  id: string;
  nodeType: 'ouBlock' | 'positionNode';
  edgeFromParentKind?: OrgChartEdgeKind;
  edgeFromParentLabel?: string;
  edgeHighlighted?: boolean;
  data: OuChartNodeData | PositionChartNodeData;
  children: LogicalChartNode[];
}

export interface OrgChartPermissions {
  canCreateOu: boolean;
  canUpdateOu: boolean;
  canCreatePosition: boolean;
  canUpdatePosition: boolean;
}

export interface OrgChartGraphCallbacks {
  onInspectOu: (refId: string) => void;
  onEditOu: (refId: string) => void;
  onMoveOu: (refId: string) => void;
  onCreateChildOu: (parentOuRefId: string, legalEntityRefId: string | null) => void;
  onCreatePositionInOu: (ouRefId: string, legalEntityRefId: string | null) => void;
  onToggleOuCollapse: (ouRefId: string) => void;
  onTogglePositionsCollapse: (ouRefId: string) => void;
  onInspectPosition: (refId: string) => void;
  onEditPosition: (refId: string) => void;
  onMovePositionReporting: (refId: string) => void;
  onCreateDirectReport: (
    managerPosRefId: string,
    orgUnitRefId: string | null,
    legalEntityRefId: string,
  ) => void;
  onUnlinkDottedLine: (refId: string) => void;
  onJumpToTwin: (twinNodeId: string, positionRefId: string) => void;
  onToggleSubordinatesCollapse: (positionRefId: string) => void;
}

export interface BuildOrgChartForestInput {
  treeRoots: readonly OrganizationTreeNodeResponse[];
  ouSummaryMap: ReadonlyMap<string, OrganizationUnitSummaryResponse>;
  positions: readonly PositionSummaryResponse[];
  positionDetailsMap: ReadonlyMap<string, PositionDetailResponse>;
  vacancyMap: ReadonlyMap<string, PositionVacancyResponse>;
  costCenterMap: ReadonlyMap<string, CostCenterSummaryResponse>;
  activeLegalEntityId: string;
  focusOuRefId: string;
  showPositions: boolean;
  showDottedLines: boolean;
  showInactive: boolean;
  direction: OrgChartDirection;
  collapsedOuIds: ReadonlySet<string>;
  collapsedPositionBranchOuIds: ReadonlySet<string>;
  collapsedPositionIds: ReadonlySet<string>;
  highlightQuery: string;
  selectedNodeId: string | null;
  selectedOuRefId: string | null;
  selectedPositionRefId: string | null;
  permissions: OrgChartPermissions;
  callbacks: OrgChartGraphCallbacks;
}

export interface BuildOrgChartForestResult {
  roots: LogicalChartNode[];
  matchedNodeIds: string[];
  totalVisibleOus: number;
  totalVisiblePositions: number;
  totalVisibleDottedTwins: number;
  unassignedPositionsCount: number;
}

export function ouNodeId(refId: string): string {
  return `ou:${refId}`;
}

export function primaryPositionNodeId(refId: string): string {
  return `pos:${refId}:primary`;
}

export function dottedPositionNodeId(refId: string): string {
  return `pos:${refId}:dotted`;
}

export function flattenOuTree(
  roots: readonly OrganizationTreeNodeResponse[],
): Map<string, OrganizationTreeNodeResponse> {
  const map = new Map<string, OrganizationTreeNodeResponse>();
  const visit = (nodes: readonly OrganizationTreeNodeResponse[]) => {
    for (const node of nodes) {
      map.set(node.refId, node);
      if (node.children.length > 0) {
        visit(node.children);
      }
    }
  };
  visit(roots);
  return map;
}

export function findOuSubtree(
  roots: readonly OrganizationTreeNodeResponse[],
  targetRefId: string,
): OrganizationTreeNodeResponse[] {
  if (!targetRefId) return [...roots];
  const queue = [...roots];
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) continue;
    if (current.refId === targetRefId) return [current];
    if (current.children.length > 0) {
      queue.push(...current.children);
    }
  }
  return [...roots];
}

export function collectPositionSubordinateIds(
  rootId: string,
  positions: readonly PositionSummaryResponse[],
): Set<string> {
  const blocked = new Set<string>([rootId]);
  let added = true;
  while (added) {
    added = false;
    for (const pos of positions) {
      if (pos.reportsToRefId && blocked.has(pos.reportsToRefId) && !blocked.has(pos.refId)) {
        blocked.add(pos.refId);
        added = true;
      }
    }
  }
  return blocked;
}

function buildEmployeePlaceholder(
  pos: PositionSummaryResponse,
  vacancy: PositionVacancyResponse | undefined,
): EmployeeAssignmentPlaceholderData {
  const headcount = Number(pos.headcount) || 1;
  return {
    headcount,
    filledCount: vacancy ? Number(vacancy.filledCount) : null,
    vacancyCount: vacancy ? Number(vacancy.vacancyCount) : null,
    isVacant: vacancy ? vacancy.isVacant : null,
    assignedEmployees: [],
  };
}

function countPositionSubtree(
  rootPosId: string,
  childrenByManager: ReadonlyMap<string, PositionSummaryResponse[]>,
  visited = new Set<string>(),
): number {
  const direct = childrenByManager.get(rootPosId) ?? [];
  let total = 0;
  for (const child of direct) {
    if (visited.has(child.refId)) continue;
    visited.add(child.refId);
    total += 1 + countPositionSubtree(child.refId, childrenByManager, visited);
  }
  return total;
}

function matchesSearch(needle: string, fields: ReadonlyArray<string | null | undefined>): boolean {
  if (!needle) return false;
  return fields.some((field) => field && field.toLowerCase().includes(needle));
}

export function buildOrgChartLogicalForest(
  input: BuildOrgChartForestInput,
): BuildOrgChartForestResult {
  const {
    treeRoots,
    ouSummaryMap,
    positions,
    positionDetailsMap,
    vacancyMap,
    costCenterMap,
    activeLegalEntityId,
    focusOuRefId,
    showPositions,
    showDottedLines,
    showInactive,
    direction,
    collapsedOuIds,
    collapsedPositionBranchOuIds,
    collapsedPositionIds,
    highlightQuery,
    selectedNodeId,
    selectedOuRefId,
    selectedPositionRefId,
    permissions,
    callbacks,
  } = input;

  const needle = highlightQuery.trim().toLowerCase();
  const filteredRoots = findOuSubtree(treeRoots, focusOuRefId).filter(
    (ou) => showInactive || ou.isActive,
  );

  const allPositionsMap = new Map(positions.map((pos) => [pos.refId, pos]));
  const visiblePositions = positions.filter((pos) => showInactive || pos.isActive);

  const positionsByOu = new Map<string, PositionSummaryResponse[]>();
  let unassignedPositionsCount = 0;
  for (const pos of visiblePositions) {
    if (!pos.orgUnitRefId) {
      unassignedPositionsCount += 1;
      continue;
    }
    const list = positionsByOu.get(pos.orgUnitRefId) ?? [];
    list.push(pos);
    positionsByOu.set(pos.orgUnitRefId, list);
  }

  for (const list of positionsByOu.values()) {
    list.sort((a, b) => {
      if (a.isLeadership !== b.isLeadership) return a.isLeadership ? -1 : 1;
      return a.code.localeCompare(b.code);
    });
  }

  const ouLabelMap = new Map<string, string>();
  for (const [refId, summary] of ouSummaryMap) {
    ouLabelMap.set(refId, `${summary.code} · ${summary.name}`);
  }
  const treeFlat = flattenOuTree(treeRoots);
  for (const [refId, node] of treeFlat) {
    if (!ouLabelMap.has(refId)) {
      ouLabelMap.set(refId, `${node.code} · ${node.name}`);
    }
  }

  const primaryLogicalByPosId = new Map<
    string,
    {
      logicalNode: LogicalChartNode;
      pos: PositionSummaryResponse;
      data: PositionChartNodeData;
    }
  >();

  let totalVisibleOus = 0;
  let totalVisiblePositions = 0;
  let totalVisibleDottedTwins = 0;
  const visitedOuIds = new Set<string>();

  const canConnect = permissions.canUpdateOu || permissions.canUpdatePosition;

  const buildOuLogicalNode = (
    ou: OrganizationTreeNodeResponse,
    parentRefId: string | null,
    isRoot: boolean,
  ): LogicalChartNode | null => {
    if (visitedOuIds.has(ou.refId)) return null;
    visitedOuIds.add(ou.refId);

    const visibleChildOus = ou.children.filter((child) => showInactive || child.isActive);
    const ouSummary = ouSummaryMap.get(ou.refId);
    const resolvedLegalEntityId =
      ouSummary?.legalEntityRefId ?? (activeLegalEntityId || null);
    const resolvedParentId = parentRefId ?? ouSummary?.parentRefId ?? null;

    const containedPositions = positionsByOu.get(ou.refId) ?? [];
    const totalHeadcount = containedPositions.reduce(
      (sum, pos) => sum + (Number(pos.headcount) || 1),
      0,
    );

    let hasVacancyInfo = false;
    let filledHeadcount = 0;
    let vacantHeadcount = 0;
    for (const pos of containedPositions) {
      const vacancy = vacancyMap.get(pos.refId);
      if (vacancy) {
        hasVacancyInfo = true;
        filledHeadcount += Number(vacancy.filledCount) || 0;
        vacantHeadcount += Number(vacancy.vacancyCount) || 0;
      }
    }

    const containedPositionPreviews: OuContainedPositionPreview[] = containedPositions
      .slice(0, 3)
      .map((pos) => ({
        refId: pos.refId,
        code: pos.code,
        title: pos.title,
        isLeadership: pos.isLeadership,
        headcount: Number(pos.headcount) || 1,
        isActive: pos.isActive,
        hasDottedLine: Boolean(positionDetailsMap.get(pos.refId)?.dottedLine),
      }));

    const costCenter = ou.costCenterRefId ? costCenterMap.get(ou.costCenterRefId) : undefined;
    const costCenterLabel = costCenter ? `${costCenter.code} · ${costCenter.name}` : null;

    const isOuCollapsed = collapsedOuIds.has(ou.refId);
    const isPositionsCollapsed = collapsedPositionBranchOuIds.has(ou.refId);
    const id = ouNodeId(ou.refId);
    const isHighlighted = matchesSearch(needle, [
      ou.code,
      ou.name,
      ou.intlName,
      ou.typeCode,
      ou.typeName,
      ou.managerCode,
      ou.managerTitle,
      costCenterLabel,
    ]);
    const isSelected = selectedNodeId === id || selectedOuRefId === ou.refId;

    const ouData: OuChartNodeData = {
      nodeKind: 'ou',
      refId: ou.refId,
      code: ou.code,
      name: ou.name,
      intlName: ou.intlName,
      typeCode: ou.typeCode,
      typeName: ou.typeName,
      typeLevel: Number(ou.typeLevel) || 0,
      depth: Number(ou.depth) || 0,
      isActive: ou.isActive,
      parentRefId: resolvedParentId,
      legalEntityRefId: resolvedLegalEntityId,
      costCenterLabel,
      managerRefId: ou.managerRefId,
      managerCode: ou.managerCode,
      managerTitle: ou.managerTitle,
      childOuCount: visibleChildOus.length,
      containedPositionsCount: containedPositions.length,
      totalHeadcount,
      filledHeadcount: hasVacancyInfo ? filledHeadcount : null,
      vacantHeadcount: hasVacancyInfo ? vacantHeadcount : null,
      containedPositionPreviews,
      isOuCollapsed,
      isPositionsCollapsed,
      showPositions,
      isHighlighted,
      isSelected,
      direction,
      canCreateOu: permissions.canCreateOu,
      canUpdateOu: permissions.canUpdateOu,
      canCreatePosition: permissions.canCreatePosition,
      canConnect,
      onInspect: callbacks.onInspectOu,
      onEdit: callbacks.onEditOu,
      onMove: callbacks.onMoveOu,
      onCreateChildOu: callbacks.onCreateChildOu,
      onCreatePosition: callbacks.onCreatePositionInOu,
      onInspectPosition: callbacks.onInspectPosition,
      onToggleOuCollapse: callbacks.onToggleOuCollapse,
      onTogglePositionsCollapse: callbacks.onTogglePositionsCollapse,
    };

    const children: LogicalChartNode[] = [];
    totalVisibleOus += 1;

    // 1. Contained Positions Tree inside this OU
    if (showPositions && !isPositionsCollapsed && containedPositions.length > 0) {
      const ouPosIdSet = new Set(containedPositions.map((p) => p.refId));
      const childrenByManager = new Map<string, PositionSummaryResponse[]>();
      const rootPositions: PositionSummaryResponse[] = [];

      for (const pos of containedPositions) {
        if (pos.reportsToRefId && ouPosIdSet.has(pos.reportsToRefId) && pos.reportsToRefId !== pos.refId) {
          const list = childrenByManager.get(pos.reportsToRefId) ?? [];
          list.push(pos);
          childrenByManager.set(pos.reportsToRefId, list);
        } else {
          rootPositions.push(pos);
        }
      }

      const visitedPos = new Set<string>();

      const buildPrimaryPositionNode = (
        pos: PositionSummaryResponse,
        edgeKindFromParent: OrgChartEdgeKind,
      ): LogicalChartNode | null => {
        if (visitedPos.has(pos.refId)) return null;
        visitedPos.add(pos.refId);

        const directChildren = childrenByManager.get(pos.refId) ?? [];
        const isSubordinatesCollapsed = collapsedPositionIds.has(pos.refId);
        const hiddenSubordinatesCount = isSubordinatesCollapsed
          ? countPositionSubtree(pos.refId, childrenByManager)
          : 0;

        const posNodeId = primaryPositionNodeId(pos.refId);
        const detail = positionDetailsMap.get(pos.refId);
        const dotted = detail?.dottedLine ?? null;
        const orgUnitLabel = pos.orgUnitRefId
          ? (ouLabelMap.get(pos.orgUnitRefId) ?? pos.orgUnitRefId)
          : null;

        const posHighlighted = matchesSearch(needle, [
          pos.code,
          pos.title,
          pos.intlTitle,
          pos.jobCode,
          pos.jobGradeCode,
          orgUnitLabel,
        ]);

        const posData: PositionChartNodeData = {
          nodeKind: 'position',
          refId: pos.refId,
          code: pos.code,
          title: pos.title,
          intlTitle: pos.intlTitle,
          jobCode: pos.jobCode,
          jobGradeCode: pos.jobGradeCode,
          orgUnitRefId: pos.orgUnitRefId,
          orgUnitLabel,
          legalEntityRefId: pos.legalEntityRefId,
          headcount: Number(pos.headcount) || 1,
          isLeadership: pos.isLeadership,
          isActive: pos.isActive,
          directReportCount: Number(pos.directReportCount) || directChildren.length,
          isPrimaryInstance: true,
          isDottedInstance: false,
          hasDottedLine: Boolean(dotted),
          dottedLineTarget: dotted
            ? {
                refId: dotted.refId,
                code: dotted.code,
                title: dotted.title,
                isInChart: false,
              }
            : null,
          reportsToRefId: pos.reportsToRefId,
          reportsToCode: pos.reportsToCode,
          twinNodeId: null,
          employeePlaceholder: buildEmployeePlaceholder(pos, vacancyMap.get(pos.refId)),
          isSubordinatesCollapsed,
          hasVisibleSubordinates: directChildren.length > 0,
          hiddenSubordinatesCount,
          isHighlighted: posHighlighted,
          isSelected: selectedNodeId === posNodeId || selectedPositionRefId === pos.refId,
          isTwinSelected: selectedPositionRefId === pos.refId,
          direction,
          canCreatePosition: permissions.canCreatePosition,
          canUpdatePosition: permissions.canUpdatePosition,
          canConnect,
          onInspect: callbacks.onInspectPosition,
          onEdit: callbacks.onEditPosition,
          onMoveReporting: callbacks.onMovePositionReporting,
          onCreateDirectReport: callbacks.onCreateDirectReport,
          onUnlinkDottedLine: callbacks.onUnlinkDottedLine,
          onJumpToTwin: callbacks.onJumpToTwin,
          onToggleSubordinatesCollapse: callbacks.onToggleSubordinatesCollapse,
        };

        const childLogicalNodes: LogicalChartNode[] = [];
        if (!isSubordinatesCollapsed) {
          for (const directChild of directChildren) {
            const built = buildPrimaryPositionNode(directChild, 'position-primary');
            if (built) childLogicalNodes.push(built);
          }
        }

        const logicalNode: LogicalChartNode = {
          id: posNodeId,
          nodeType: 'positionNode',
          edgeFromParentKind: edgeKindFromParent,
          edgeHighlighted: selectedPositionRefId === pos.refId,
          data: posData,
          children: childLogicalNodes,
        };

        primaryLogicalByPosId.set(pos.refId, { logicalNode, pos, data: posData });
        totalVisiblePositions += 1;
        return logicalNode;
      };

      for (const rootPos of rootPositions) {
        const built = buildPrimaryPositionNode(rootPos, 'ou-to-position');
        if (built) children.push(built);
      }

      // Defensive pass: if a cycle existed inside the OU's position graph, emit remaining positions as roots
      for (const pos of containedPositions) {
        if (!visitedPos.has(pos.refId)) {
          const built = buildPrimaryPositionNode(pos, 'ou-to-position');
          if (built) children.push(built);
        }
      }
    }

    // 2. Child OUs
    if (!isOuCollapsed) {
      for (const childOu of visibleChildOus) {
        const builtOu = buildOuLogicalNode(childOu, ou.refId, false);
        if (builtOu) children.push(builtOu);
      }
    }

    return {
      id,
      nodeType: 'ouBlock',
      edgeFromParentKind: isRoot ? undefined : 'ou-hierarchy',
      edgeHighlighted: !isRoot && selectedOuRefId === ou.refId,
      data: ouData,
      children,
    };
  };

  const roots: LogicalChartNode[] = [];
  for (const rootOu of filteredRoots) {
    const built = buildOuLogicalNode(rootOu, null, true);
    if (built) roots.push(built);
  }

  // Pass 2: Attach Dotted-Line Secondary Position Nodes under their dotted-line manager's Primary node
  for (const entry of primaryLogicalByPosId.values()) {
    const detail = positionDetailsMap.get(entry.pos.refId);
    const dotted = detail?.dottedLine ?? null;
    if (!dotted) continue;

    const targetManager = primaryLogicalByPosId.get(dotted.refId);
    if (!targetManager) {
      entry.data.dottedLineTarget = {
        refId: dotted.refId,
        code: dotted.code,
        title: dotted.title,
        isInChart: false,
        reason: allPositionsMap.has(dotted.refId) ? 'hidden' : 'external',
      };
      continue;
    }

    if (!showDottedLines) {
      entry.data.dottedLineTarget = {
        refId: dotted.refId,
        code: dotted.code,
        title: dotted.title,
        isInChart: false,
        reason: 'hidden',
      };
      continue;
    }

    const twinId = dottedPositionNodeId(entry.pos.refId);
    entry.data.dottedLineTarget = {
      refId: dotted.refId,
      code: dotted.code,
      title: dotted.title,
      isInChart: true,
    };
    entry.data.twinNodeId = twinId;

    const dottedData: PositionChartNodeData = {
      ...entry.data,
      isPrimaryInstance: false,
      isDottedInstance: true,
      hasDottedLine: true,
      twinNodeId: entry.logicalNode.id,
      hasVisibleSubordinates: false,
      hiddenSubordinatesCount: 0,
      isSubordinatesCollapsed: false,
      isSelected:
        selectedNodeId === twinId || selectedPositionRefId === entry.pos.refId,
      isTwinSelected: selectedPositionRefId === entry.pos.refId,
    };

    const dottedLogicalNode: LogicalChartNode = {
      id: twinId,
      nodeType: 'positionNode',
      edgeFromParentKind: 'position-dotted',
      edgeFromParentLabel: 'Dotted',
      edgeHighlighted: selectedPositionRefId === entry.pos.refId,
      data: dottedData,
      children: [],
    };

    targetManager.logicalNode.children.push(dottedLogicalNode);
    totalVisibleDottedTwins += 1;
  }

  // Collect matched node IDs in deterministic DFS order for search jumping
  const matchedNodeIds: string[] = [];
  if (needle) {
    const collectMatches = (nodes: readonly LogicalChartNode[]) => {
      for (const node of nodes) {
        if (node.data.isHighlighted) {
          matchedNodeIds.push(node.id);
        }
        if (node.children.length > 0) {
          collectMatches(node.children);
        }
      }
    };
    collectMatches(roots);
  }

  return {
    roots,
    matchedNodeIds,
    totalVisibleOus,
    totalVisiblePositions,
    totalVisibleDottedTwins,
    unassignedPositionsCount,
  };
}
