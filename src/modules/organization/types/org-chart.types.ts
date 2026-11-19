import type { Edge, Node } from '@xyflow/react';

export type OrgChartDirection = 'TB' | 'LR';

export type OrgChartEdgeKind =
  | 'ou-hierarchy'
  | 'position-primary'
  | 'position-dotted'
  | 'position-cross-ou';

export interface AssignedEmployeePreview {
  employeeRefId: string;
  fullName: string;
  employeeCode?: string | null;
  avatarUrl?: string | null;
}

export interface EmployeeAssignmentPlaceholderData {
  headcount: number;
  filledCount: number | null;
  vacancyCount: number | null;
  isVacant: boolean | null;
  /** Future hook-in point when Employee Assignment HR API becomes available. */
  assignedEmployees: readonly AssignedEmployeePreview[];
}

export interface OuContainedPositionPreview {
  refId: string;
  code: string;
  title: string;
  isLeadership: boolean;
  headcount: number;
  isActive: boolean;
  hasDottedLine: boolean;
}

export interface OuChartNodeData extends Record<string, unknown> {
  nodeKind: 'ou';
  refId: string;
  code: string;
  name: string;
  intlName: string;
  typeCode: string;
  typeName: string;
  typeLevel: number;
  depth: number;
  isActive: boolean;
  parentRefId: string | null;
  legalEntityRefId: string | null;
  costCenterLabel: string | null;
  managerRefId: string | null;
  managerCode: string | null;
  managerTitle: string | null;
  childOuCount: number;
  containedPositionsCount: number;
  totalHeadcount: number;
  filledHeadcount: number | null;
  vacantHeadcount: number | null;
  containedPositionPreviews: readonly OuContainedPositionPreview[];
  isOuCollapsed: boolean;
  isPositionsCollapsed: boolean;
  showPositions: boolean;
  isContainerExpanded: boolean;
  internalPositionCount: number;
  isHighlighted: boolean;
  isSelected: boolean;
  isDimmed: boolean;
  isChainHighlighted: boolean;
  isFocusedRoot: boolean;
  direction: OrgChartDirection;
  canCreateOu: boolean;
  canUpdateOu: boolean;
  canCreatePosition: boolean;
  canConnect: boolean;
  onInspect: (refId: string) => void;
  onEdit: (refId: string) => void;
  onMove: (refId: string) => void;
  onCreateChildOu: (parentOuRefId: string, legalEntityRefId: string | null) => void;
  onCreatePosition: (ouRefId: string, legalEntityRefId: string | null) => void;
  onInspectPosition: (positionRefId: string) => void;
  onToggleOuCollapse: (ouRefId: string) => void;
  onTogglePositionsCollapse: (ouRefId: string) => void;
  onFocusOu: (ouRefId: string) => void;
  onHoverNode: (nodeId: string | null) => void;
}

export interface PositionDottedLineTargetInfo {
  refId: string;
  code: string;
  title: string;
  isInChart: boolean;
  reason?: 'external' | 'hidden';
}

export interface PositionCrossOuManagerInfo {
  refId: string;
  code: string;
  title: string;
  orgUnitRefId: string | null;
  orgUnitLabel: string | null;
  managerNodeId: string | null;
  isInChart: boolean;
}

export interface PositionChartNodeData extends Record<string, unknown> {
  nodeKind: 'position';
  refId: string;
  code: string;
  title: string;
  intlTitle: string;
  jobCode: string;
  jobGradeCode: string;
  orgUnitRefId: string | null;
  orgUnitLabel: string | null;
  containerOuRefId: string;
  legalEntityRefId: string;
  headcount: number;
  isLeadership: boolean;
  isActive: boolean;
  directReportCount: number;
  isPrimaryInstance: boolean;
  isDottedInstance: boolean;
  hasDottedLine: boolean;
  dottedLineTarget: PositionDottedLineTargetInfo | null;
  crossOuManager: PositionCrossOuManagerInfo | null;
  reportsToRefId: string | null;
  reportsToCode: string | null;
  twinNodeId: string | null;
  employeePlaceholder: EmployeeAssignmentPlaceholderData;
  isSubordinatesCollapsed: boolean;
  hasVisibleSubordinates: boolean;
  hiddenSubordinatesCount: number;
  isHighlighted: boolean;
  isSelected: boolean;
  isTwinSelected: boolean;
  isDimmed: boolean;
  isChainHighlighted: boolean;
  direction: OrgChartDirection;
  canCreatePosition: boolean;
  canUpdatePosition: boolean;
  canConnect: boolean;
  onInspect: (refId: string) => void;
  onEdit: (refId: string) => void;
  onMoveReporting: (refId: string) => void;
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

export type OrgChartFlowNode =
  | Node<OuChartNodeData, 'ouBlock'>
  | Node<PositionChartNodeData, 'positionNode'>;

export interface OrgChartEdgeData extends Record<string, unknown> {
  edgeKind: OrgChartEdgeKind;
  label?: string;
  isHighlighted?: boolean;
  isDimmed?: boolean;
}

export type OrgChartFlowEdge = Edge<OrgChartEdgeData, 'orgEdge'>;

export type PendingCanvasConnection =
  | {
      kind: 'move-ou';
      sourceParentOuRefId: string;
      targetChildOuRefId: string;
    }
  | {
      kind: 'move-position-primary';
      managerPosRefId: string;
      subordinatePosRefId: string;
      requiresOuMove: boolean;
      targetOrgUnitRefId: string;
    }
  | {
      kind: 'move-position-dotted';
      dottedManagerPosRefId: string;
      subordinatePosRefId: string;
    };

export type OrgChartDeleteTarget =
  | { kind: 'ou'; refId: string; code: string; name: string }
  | { kind: 'position'; refId: string; code: string; name: string };
