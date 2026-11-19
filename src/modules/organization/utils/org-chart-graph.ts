import type { CostCenterSummaryResponse } from '@/core/api/generated/types/CostCenterSummaryResponse';
import type { OrganizationTreeNodeResponse } from '@/core/api/generated/types/OrganizationTreeNodeResponse';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { PositionDetailResponse } from '@/core/api/generated/types/PositionDetailResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import type { PositionVacancyResponse } from '@/core/api/generated/types/PositionVacancyResponse';
import type {
  EmployeeAssignmentPlaceholderData,
  OrgChartDirection,
  OuChartNodeData,
  OuContainedPositionPreview,
  PositionChartNodeData,
} from '@/modules/organization/types/org-chart.types';

export interface LogicalPositionNode {
  id: string;
  containerOuRefId: string;
  edgeFromParentKind?: 'position-primary' | 'position-dotted';
  edgeFromParentLabel?: string;
  edgeHighlighted?: boolean;
  data: PositionChartNodeData;
  children: LogicalPositionNode[];
}

export interface LogicalOuNode {
  id: string;
  edgeFromParentKind?: 'ou-hierarchy';
  edgeHighlighted?: boolean;
  data: OuChartNodeData;
  /** Position roots rendered physically INSIDE this OU container */
  internalPositionRoots: LogicalPositionNode[];
  /** Child OU containers rendered OUTSIDE this OU container */
  childOus: LogicalOuNode[];
}

export interface CrossOuOverlayEdgeSpec {
  id: string;
  sourceNodeId: string;
  targetNodeId: string;
  label: string;
}

export interface OuBreadcrumbItem {
  refId: string;
  code: string;
  name: string;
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
  onFocusOu: (ouRefId: string) => void;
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
  onJumpToNode: (nodeId: string, positionRefId: string) => void;
  onToggleSubordinatesCollapse: (positionRefId: string) => void;
  onHoverNode: (nodeId: string | null) => void;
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
  hoveredNodeId: string | null;
  permissions: OrgChartPermissions;
  callbacks: OrgChartGraphCallbacks;
}

export interface BuildOrgChartForestResult {
  roots: LogicalOuNode[];
  crossOuOverlayEdges: CrossOuOverlayEdgeSpec[];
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

export function buildOuBreadcrumbPath(
  roots: readonly OrganizationTreeNodeResponse[],
  targetRefId: string,
): OuBreadcrumbItem[] {
  if (!targetRefId) return [];
  const dfs = (
    nodes: readonly OrganizationTreeNodeResponse[],
    trail: OuBreadcrumbItem[],
  ): OuBreadcrumbItem[] | null => {
    for (const node of nodes) {
      const nextTrail = [...trail, { refId: node.refId, code: node.code, name: node.name }];
      if (node.refId === targetRefId) return nextTrail;
      if (node.children.length > 0) {
        const found = dfs(node.children, nextTrail);
        if (found) return found;
      }
    }
    return null;
  };
  return dfs(roots, []) ?? [];
}

export function computeInitialCollapseState(
  treeRoots: readonly OrganizationTreeNodeResponse[],
  positions: readonly PositionSummaryResponse[],
): { collapsedOuIds: Set<string>; collapsedPositionBranchOuIds: Set<string> } {
  const collapsedOuIds = new Set<string>();
  const collapsedPositionBranchOuIds = new Set<string>();

  if (positions.length <= 25) {
    return { collapsedOuIds, collapsedPositionBranchOuIds };
  }

  const visit = (nodes: readonly OrganizationTreeNodeResponse[], depth: number) => {
    for (const ou of nodes) {
      if (depth >= 2 && ou.children.length > 0) {
        collapsedOuIds.add(ou.refId);
      }
      if (depth >= 1) {
        collapsedPositionBranchOuIds.add(ou.refId);
      }
      if (ou.children.length > 0) {
        visit(ou.children, depth + 1);
      }
    }
  };
  visit(treeRoots, 0);

  return { collapsedOuIds, collapsedPositionBranchOuIds };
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
    hoveredNodeId,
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
      logicalNode: LogicalPositionNode;
      pos: PositionSummaryResponse;
      data: PositionChartNodeData;
    }
  >();
  const logicalOuById = new Map<string, LogicalOuNode>();
  const ouParentMap = new Map<string, string | null>();
  const posDirectChildrenNodeIds = new Map<string, string[]>();

  let totalVisibleOus = 0;
  let totalVisiblePositions = 0;
  let totalVisibleDottedTwins = 0;
  const visitedOuIds = new Set<string>();

  const canConnect = permissions.canUpdateOu || permissions.canUpdatePosition;

  const buildOuLogicalNode = (
    ou: OrganizationTreeNodeResponse,
    parentRefId: string | null,
    isRoot: boolean,
  ): LogicalOuNode | null => {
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

    ouParentMap.set(id, parentRefId ? ouNodeId(parentRefId) : null);

    const internalPositionRoots: LogicalPositionNode[] = [];
    let internalPositionCount = 0;

    if (showPositions && !isPositionsCollapsed && containedPositions.length > 0) {
      const ouPosIdSet = new Set(containedPositions.map((p) => p.refId));
      const childrenByManager = new Map<string, PositionSummaryResponse[]>();
      const rootPositions: PositionSummaryResponse[] = [];

      for (const pos of containedPositions) {
        if (
          pos.reportsToRefId &&
          ouPosIdSet.has(pos.reportsToRefId) &&
          pos.reportsToRefId !== pos.refId
        ) {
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
        edgeKindFromParent?: 'position-primary',
      ): LogicalPositionNode | null => {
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

        let crossOuManager: PositionChartNodeData['crossOuManager'] = null;
        if (pos.reportsToRefId && !ouPosIdSet.has(pos.reportsToRefId)) {
          const mgr = allPositionsMap.get(pos.reportsToRefId);
          if (mgr) {
            crossOuManager = {
              refId: mgr.refId,
              code: mgr.code,
              title: mgr.title,
              orgUnitRefId: mgr.orgUnitRefId,
              orgUnitLabel: mgr.orgUnitRefId ? (ouLabelMap.get(mgr.orgUnitRefId) ?? null) : null,
              managerNodeId: null,
              isInChart: false,
            };
          }
        }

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
          containerOuRefId: ou.refId,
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
          crossOuManager,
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
          isDimmed: false,
          isChainHighlighted: false,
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
          onJumpToNode: callbacks.onJumpToNode,
          onToggleSubordinatesCollapse: callbacks.onToggleSubordinatesCollapse,
          onHoverNode: callbacks.onHoverNode,
        };

        const childLogicalNodes: LogicalPositionNode[] = [];
        const childNodeIds: string[] = [];
        if (!isSubordinatesCollapsed) {
          for (const directChild of directChildren) {
            const built = buildPrimaryPositionNode(directChild, 'position-primary');
            if (built) {
              childLogicalNodes.push(built);
              childNodeIds.push(built.id);
            }
          }
        }
        posDirectChildrenNodeIds.set(posNodeId, childNodeIds);

        const logicalNode: LogicalPositionNode = {
          id: posNodeId,
          containerOuRefId: ou.refId,
          edgeFromParentKind: edgeKindFromParent,
          edgeHighlighted: selectedPositionRefId === pos.refId,
          data: posData,
          children: childLogicalNodes,
        };

        primaryLogicalByPosId.set(pos.refId, { logicalNode, pos, data: posData });
        totalVisiblePositions += 1;
        internalPositionCount += 1;
        return logicalNode;
      };

      for (const rootPos of rootPositions) {
        const built = buildPrimaryPositionNode(rootPos);
        if (built) internalPositionRoots.push(built);
      }

      // Defensive pass: if a cycle existed inside the OU's position graph, emit remaining positions as roots
      for (const pos of containedPositions) {
        if (!visitedPos.has(pos.refId)) {
          const built = buildPrimaryPositionNode(pos);
          if (built) internalPositionRoots.push(built);
        }
      }
    }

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
      isContainerExpanded: showPositions && !isPositionsCollapsed && internalPositionCount > 0,
      internalPositionCount,
      isHighlighted,
      isSelected,
      isDimmed: false,
      isChainHighlighted: false,
      isFocusedRoot: Boolean(focusOuRefId) && ou.refId === focusOuRefId,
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
      onFocusOu: callbacks.onFocusOu,
      onHoverNode: callbacks.onHoverNode,
    };

    totalVisibleOus += 1;

    const childOus: LogicalOuNode[] = [];
    if (!isOuCollapsed) {
      for (const childOu of visibleChildOus) {
        const builtOu = buildOuLogicalNode(childOu, ou.refId, false);
        if (builtOu) childOus.push(builtOu);
      }
    }

    const ouLogical: LogicalOuNode = {
      id,
      edgeFromParentKind: isRoot ? undefined : 'ou-hierarchy',
      edgeHighlighted: !isRoot && selectedOuRefId === ou.refId,
      data: ouData,
      internalPositionRoots,
      childOus,
    };

    logicalOuById.set(id, ouLogical);
    return ouLogical;
  };

  const roots: LogicalOuNode[] = [];
  for (const rootOu of filteredRoots) {
    const built = buildOuLogicalNode(rootOu, null, true);
    if (built) roots.push(built);
  }

  // Pass 2: Attach Dotted-Line Secondary Position Nodes & Resolve Cross-OU Primary Manager Links
  const candidateCrossOuEdges: CrossOuOverlayEdgeSpec[] = [];

  for (const entry of primaryLogicalByPosId.values()) {
    // 2a. Cross-OU Primary Manager Resolution
    if (entry.data.crossOuManager) {
      const mgrEntry = primaryLogicalByPosId.get(entry.data.crossOuManager.refId);
      if (mgrEntry) {
        entry.data.crossOuManager.isInChart = true;
        entry.data.crossOuManager.managerNodeId = mgrEntry.logicalNode.id;
        candidateCrossOuEdges.push({
          id: `edge:cross-ou:${mgrEntry.logicalNode.id}->${entry.logicalNode.id}`,
          sourceNodeId: mgrEntry.logicalNode.id,
          targetNodeId: entry.logicalNode.id,
          label: 'Cross-OU',
        });
      }
    }

    // 2b. Dotted-Line Secondary Twin Attachment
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
    const targetContainerOuRefId = targetManager.logicalNode.containerOuRefId;

    entry.data.dottedLineTarget = {
      refId: dotted.refId,
      code: dotted.code,
      title: dotted.title,
      isInChart: true,
    };
    entry.data.twinNodeId = twinId;

    const dottedData: PositionChartNodeData = {
      ...entry.data,
      containerOuRefId: targetContainerOuRefId,
      crossOuManager: null,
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

    const dottedLogicalNode: LogicalPositionNode = {
      id: twinId,
      containerOuRefId: targetContainerOuRefId,
      edgeFromParentKind: 'position-dotted',
      edgeFromParentLabel: 'Dotted',
      edgeHighlighted: selectedPositionRefId === entry.pos.refId,
      data: dottedData,
      children: [],
    };

    targetManager.logicalNode.children.push(dottedLogicalNode);
    const existingChildren = posDirectChildrenNodeIds.get(targetManager.logicalNode.id) ?? [];
    existingChildren.push(twinId);
    posDirectChildrenNodeIds.set(targetManager.logicalNode.id, existingChildren);

    const hostOu = logicalOuById.get(ouNodeId(targetContainerOuRefId));
    if (hostOu) {
      hostOu.data.internalPositionCount += 1;
      hostOu.data.isContainerExpanded =
        hostOu.data.showPositions && !hostOu.data.isPositionsCollapsed && hostOu.data.internalPositionCount > 0;
    }

    totalVisibleDottedTwins += 1;
  }

  // Pass 3: Chain Highlighting & Dimming
  const activeFocusNodeId = hoveredNodeId ?? selectedNodeId;
  const highlightedNodeIds = new Set<string>();

  if (activeFocusNodeId) {
    if (activeFocusNodeId.startsWith('ou:')) {
      const focusedOu = logicalOuById.get(activeFocusNodeId);
      if (focusedOu) {
        highlightedNodeIds.add(focusedOu.id);

        // Ancestor OUs
        let cursor = ouParentMap.get(focusedOu.id) ?? null;
        while (cursor) {
          highlightedNodeIds.add(cursor);
          cursor = ouParentMap.get(cursor) ?? null;
        }

        // Direct child OUs
        for (const childOu of focusedOu.childOus) {
          highlightedNodeIds.add(childOu.id);
        }

        // All positions inside this OU container
        const markInternalPositions = (posNodes: readonly LogicalPositionNode[]) => {
          for (const p of posNodes) {
            highlightedNodeIds.add(p.id);
            markInternalPositions(p.children);
          }
        };
        markInternalPositions(focusedOu.internalPositionRoots);
      }
    } else if (activeFocusNodeId.startsWith('pos:')) {
      const rawPosRefId = activeFocusNodeId
        .replace(/^pos:/, '')
        .replace(/:(primary|dotted)$/, '');

      const primaryEntry = primaryLogicalByPosId.get(rawPosRefId);
      highlightedNodeIds.add(activeFocusNodeId);

      if (primaryEntry) {
        highlightedNodeIds.add(primaryEntry.logicalNode.id);
        highlightedNodeIds.add(ouNodeId(primaryEntry.logicalNode.containerOuRefId));
        if (primaryEntry.data.twinNodeId) {
          highlightedNodeIds.add(primaryEntry.data.twinNodeId);
        }

        // Direct children (primary + dotted)
        const directIds = posDirectChildrenNodeIds.get(primaryEntry.logicalNode.id) ?? [];
        for (const childId of directIds) {
          highlightedNodeIds.add(childId);
        }

        // Upward reporting chain (intra-OU and cross-OU)
        const visitedChain = new Set<string>([rawPosRefId]);
        let mgrId = primaryEntry.pos.reportsToRefId;
        while (mgrId && !visitedChain.has(mgrId)) {
          visitedChain.add(mgrId);
          const mgrEntry = primaryLogicalByPosId.get(mgrId);
          if (!mgrEntry) break;
          highlightedNodeIds.add(mgrEntry.logicalNode.id);
          highlightedNodeIds.add(ouNodeId(mgrEntry.logicalNode.containerOuRefId));
          mgrId = mgrEntry.pos.reportsToRefId;
        }

        // Dotted manager if present
        const dottedTargetId = primaryEntry.data.dottedLineTarget?.refId;
        if (dottedTargetId) {
          const dottedMgr = primaryLogicalByPosId.get(dottedTargetId);
          if (dottedMgr) {
            highlightedNodeIds.add(dottedMgr.logicalNode.id);
            highlightedNodeIds.add(ouNodeId(dottedMgr.logicalNode.containerOuRefId));
          }
        }
      }
    }

    // Apply dimming & chain highlight flags across the logical forest
    const applyHighlightToPositions = (posNodes: LogicalPositionNode[]) => {
      for (const p of posNodes) {
        const inChain = highlightedNodeIds.has(p.id);
        p.data.isChainHighlighted = inChain;
        p.data.isDimmed = !inChain;
        if (inChain) p.edgeHighlighted = true;
        applyHighlightToPositions(p.children);
      }
    };

    const applyHighlightToOus = (ouNodes: LogicalOuNode[]) => {
      for (const ou of ouNodes) {
        const inChain = highlightedNodeIds.has(ou.id);
        ou.data.isChainHighlighted = inChain;
        ou.data.isDimmed = !inChain;
        if (inChain) ou.edgeHighlighted = true;
        applyHighlightToPositions(ou.internalPositionRoots);
        applyHighlightToOus(ou.childOus);
      }
    };

    if (highlightedNodeIds.size > 0) {
      applyHighlightToOus(roots);
    }
  }

  // Only emit cross-OU overlay edges that connect to the active highlighted chain
  const crossOuOverlayEdges =
    highlightedNodeIds.size > 0
      ? candidateCrossOuEdges.filter(
          (edge) =>
            highlightedNodeIds.has(edge.sourceNodeId) &&
            highlightedNodeIds.has(edge.targetNodeId),
        )
      : [];

  // Collect matched node IDs in deterministic DFS order for search jumping
  const matchedNodeIds: string[] = [];
  if (needle) {
    const collectPositionMatches = (posNodes: readonly LogicalPositionNode[]) => {
      for (const posNode of posNodes) {
        if (posNode.data.isHighlighted) {
          matchedNodeIds.push(posNode.id);
        }
        if (posNode.children.length > 0) {
          collectPositionMatches(posNode.children);
        }
      }
    };
    const collectOuMatches = (ouNodes: readonly LogicalOuNode[]) => {
      for (const ouNode of ouNodes) {
        if (ouNode.data.isHighlighted) {
          matchedNodeIds.push(ouNode.id);
        }
        collectPositionMatches(ouNode.internalPositionRoots);
        collectOuMatches(ouNode.childOus);
      }
    };
    collectOuMatches(roots);
  }

  return {
    roots,
    crossOuOverlayEdges,
    matchedNodeIds,
    totalVisibleOus,
    totalVisiblePositions,
    totalVisibleDottedTwins,
    unassignedPositionsCount,
  };
}
