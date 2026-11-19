import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
  useEdgesState,
  useNodesInitialized,
  useNodesState,
  useReactFlow,
  type Connection,
} from '@xyflow/react';
import { FolderPlus, Loader2, Lock, Plus, UserPlus } from 'lucide-react';
import { toast } from 'sonner';
import type { OrganizationUnitSummaryResponse } from '@/core/api/generated/types/OrganizationUnitSummaryResponse';
import type { PositionSummaryResponse } from '@/core/api/generated/types/PositionSummaryResponse';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { EmptyState, PageHeader, PageShell, Panel } from '@/core/components/ui/page-kit';
import { Skeleton } from '@/core/components/ui/skeleton';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { useAppAbility } from '@/core/utils/ability-context';
import { OrgHeaderMeta } from '@/modules/organization/components/org-crud-ui';
import {
  CanvasConnectionConfirmDialog,
  INITIAL_OU_FORM,
  INITIAL_POSITION_FORM,
  MoveOuParentDialog,
  MovePositionReportingDialog,
  OrgChartDeleteDialog,
  OuChartFormDialog,
  PositionChartFormDialog,
  type OuDialogControllerState,
  type PositionDialogControllerState,
} from '@/modules/organization/components/org-chart/org-chart-dialogs';
import { OrgChartBreadcrumbs } from '@/modules/organization/components/org-chart/org-chart-breadcrumbs';
import { OrgChartEdge } from '@/modules/organization/components/org-chart/org-chart-edge';
import { OrgChartInspectSheet } from '@/modules/organization/components/org-chart/org-chart-inspect-sheet';
import { OrgChartToolbar } from '@/modules/organization/components/org-chart/org-chart-toolbar';
import { OuChartNode } from '@/modules/organization/components/org-chart/ou-chart-node';
import { PositionChartNode } from '@/modules/organization/components/org-chart/position-chart-node';
import {
  collectDescendantIds,
  ConfirmActionDialog,
  OrgCopyLinkButton,
} from '@/modules/organization/components/org-form-helpers';
import { useOrgChartData } from '@/modules/organization/hooks/use-org-chart-data';
import { useOrgModulePage } from '@/modules/organization/hooks/use-org-module-state';
import type {
  OrgChartDeleteTarget,
  OrgChartDirection,
  OrgChartFlowEdge,
  OrgChartFlowNode,
  PendingCanvasConnection,
} from '@/modules/organization/types/org-chart.types';
import {
  buildOrgChartLogicalForest,
  buildOuBreadcrumbPath,
  collectPositionSubordinateIds,
  computeInitialCollapseState,
  flattenOuTree,
} from '@/modules/organization/utils/org-chart-graph';
import { layoutOrgChartForest } from '@/modules/organization/utils/org-chart-layout';

const NODE_TYPES = {
  ouBlock: OuChartNode,
  positionNode: PositionChartNode,
} as const;

const EDGE_TYPES = {
  orgEdge: OrgChartEdge,
} as const;

function parseOuNodeId(nodeId: string | null | undefined): string | null {
  if (!nodeId || !nodeId.startsWith('ou:')) return null;
  return nodeId.slice(3);
}

function parsePrimaryPosNodeId(nodeId: string | null | undefined): string | null {
  if (!nodeId || !nodeId.startsWith('pos:') || !nodeId.endsWith(':primary')) return null;
  return nodeId.slice(4, -8);
}

export default function OrgChartPage(props: WorkspacePageProps) {
  return (
    <ReactFlowProvider>
      <OrgChartWorkspace {...props} />
    </ReactFlowProvider>
  );
}

function OrgChartWorkspace({ module, menu, sectionId, search }: WorkspacePageProps) {
  const navigate = useNavigate();
  const ability = useAppAbility();
  const isImpersonating = useShellConfigStore((state) => Boolean(state.impersonatedUserId));
  const density = useShellConfigStore((state) => state.density);

  const canCreateOu = !isImpersonating && ability.can('create', 'OrganizationUnit');
  const canUpdateOu = !isImpersonating && ability.can('update', 'OrganizationUnit');
  const canCreatePosition = !isImpersonating && ability.can('create', 'Position');
  const canUpdatePosition = !isImpersonating && ability.can('update', 'Position');
  const canConnect = canUpdateOu || canUpdatePosition;

  const {
    scope,
    eyebrow,
    sectionTitle,
    copyDeepLink,
    updateSearch,
    applyFilterPatch,
    keyword,
    setKeyword,
  } = useOrgModulePage({ module, menu, sectionId, search });

  const { fitView, setCenter, getNode, getInternalNode } = useReactFlow<
    OrgChartFlowNode,
    OrgChartFlowEdge
  >();
  const nodesInitialized = useNodesInitialized();
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  // Local canvas view state
  const [direction, setDirection] = useState<OrgChartDirection>('TB');
  const [showPositions, setShowPositions] = useState(true);
  const [showDottedLines, setShowDottedLines] = useState(true);
  const [showInactive, setShowInactive] = useState(false);
  const [collapsedOuIds, setCollapsedOuIds] = useState<Set<string>>(() => new Set());
  const [collapsedPositionBranchOuIds, setCollapsedPositionBranchOuIds] = useState<Set<string>>(
    () => new Set(),
  );
  const [collapsedPositionIds, setCollapsedPositionIds] = useState<Set<string>>(() => new Set());
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedOuRefId, setSelectedOuRefId] = useState<string | null>(null);
  const [selectedPositionRefId, setSelectedPositionRefId] = useState<string | null>(null);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [activeMatchIndex, setActiveMatchIndex] = useState(0);

  // Dialog states
  const [ouDialog, setOuDialog] = useState<OuDialogControllerState>({
    open: false,
    editingRefId: null,
    prefillParentRefId: '',
    prefillLegalEntityRefId: '',
    initialValues: INITIAL_OU_FORM,
  });
  const [posDialog, setPosDialog] = useState<PositionDialogControllerState>({
    open: false,
    editingRefId: null,
    prefillLegalEntityRefId: '',
    prefillOrgUnitRefId: '',
    prefillReportsToRefId: '',
    initialValues: INITIAL_POSITION_FORM,
  });
  const [moveOuTarget, setMoveOuTarget] = useState<OrganizationUnitSummaryResponse | null>(null);
  const [moveReportingTarget, setMoveReportingTarget] = useState<PositionSummaryResponse | null>(
    null,
  );
  const [pendingConnection, setPendingConnection] = useState<PendingCanvasConnection | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<OrgChartDeleteTarget | null>(null);
  const [unlinkDottedTarget, setUnlinkDottedTarget] = useState<PositionSummaryResponse | null>(
    null,
  );

  const inspectId = search.inspectId ?? '';

  const data = useOrgChartData({
    scope,
    legalEntitySearchRefId: search.legalEntityRefId ?? '',
    showInactive,
    loadOuLookups: ouDialog.open,
    loadPositionLookups: posDialog.open,
    loadNonPoolManagers: ouDialog.open || Boolean(inspectId),
  });

  const {
    legalEntities,
    activeLegalEntityId,
    treeQuery,
    treeRoots,
    allOus,
    legalEntityOus,
    ouSummaryMap,
    positionsQuery,
    positions,
    positionDetailsMap,
    isHydratingDottedLines,
    vacancyMap,
    costCenterMap,
    nonPoolManagerOptions,
    unitTypes,
    jobs,
    grades,
    refetchAll,
    mutations,
  } = data;

  const positionMap = useMemo(
    () => new Map(positions.map((pos) => [pos.refId, pos])),
    [positions],
  );

  const treeNodeMap = useMemo(() => flattenOuTree(treeRoots), [treeRoots]);

  const inspectKind: 'ou' | 'position' | null = useMemo(() => {
    if (!inspectId) return null;
    if (search.kind === 'ou' || search.kind === 'position') return search.kind;
    if (ouSummaryMap.has(inspectId) || treeNodeMap.has(inspectId)) return 'ou';
    if (positionMap.has(inspectId)) return 'position';
    return null;
  }, [inspectId, search.kind, ouSummaryMap, treeNodeMap, positionMap]);

  // Handle ?action=create deep-link handshake
  useEffect(() => {
    if (search.action !== 'create') return;
    if (search.orgUnitRefId) {
      setPosDialog({
        open: true,
        editingRefId: null,
        prefillLegalEntityRefId: activeLegalEntityId,
        prefillOrgUnitRefId: search.orgUnitRefId,
        prefillReportsToRefId: '',
        initialValues: {
          ...INITIAL_POSITION_FORM,
          legalEntityRefId: activeLegalEntityId,
          orgUnitRefId: search.orgUnitRefId,
        },
      });
    } else if (canCreateOu) {
      setOuDialog({
        open: true,
        editingRefId: null,
        prefillParentRefId: '',
        prefillLegalEntityRefId: activeLegalEntityId,
        initialValues: {
          ...INITIAL_OU_FORM,
          legalEntityRefId: activeLegalEntityId,
        },
      });
    }
    updateSearch({ action: undefined }, true);
  }, [search.action, search.orgUnitRefId, activeLegalEntityId, canCreateOu, updateSearch]);

  // Dialog openers
  const openCreateOu = useCallback(
    (parentRefId = '', legalEntityRefId = activeLegalEntityId) => {
      setOuDialog({
        open: true,
        editingRefId: null,
        prefillParentRefId: parentRefId,
        prefillLegalEntityRefId: legalEntityRefId || activeLegalEntityId,
        initialValues: {
          ...INITIAL_OU_FORM,
          parentRefId,
          legalEntityRefId: legalEntityRefId || activeLegalEntityId,
        },
      });
    },
    [activeLegalEntityId],
  );

  const openEditOu = useCallback(
    (refId: string) => {
      const summary = ouSummaryMap.get(refId);
      const treeNode = treeNodeMap.get(refId);
      setOuDialog({
        open: true,
        editingRefId: refId,
        prefillParentRefId: '',
        prefillLegalEntityRefId: '',
        initialValues: {
          code: summary?.code ?? treeNode?.code ?? '',
          name: summary?.name ?? treeNode?.name ?? '',
          intlName: summary?.intlName ?? treeNode?.intlName ?? '',
          typeRefId: summary?.typeRefId ?? treeNode?.typeRefId ?? '',
          parentRefId: summary?.parentRefId ?? '',
          legalEntityRefId: summary?.legalEntityRefId ?? activeLegalEntityId,
          costCenterRefId: treeNode?.costCenterRefId ?? '',
          managerRefId: summary?.managerRefId ?? treeNode?.managerRefId ?? '',
          allowExternalManager: false,
          description: '',
        },
      });
    },
    [ouSummaryMap, treeNodeMap, activeLegalEntityId],
  );

  const openMoveOu = useCallback(
    (refId: string) => {
      const summary = ouSummaryMap.get(refId);
      if (summary) {
        setMoveOuTarget(summary);
        return;
      }
      const treeNode = treeNodeMap.get(refId);
      if (!treeNode) return;
      setMoveOuTarget({
        refId: treeNode.refId,
        code: treeNode.code,
        name: treeNode.name,
        intlName: treeNode.intlName,
        typeRefId: treeNode.typeRefId,
        typeCode: treeNode.typeCode,
        typeName: treeNode.typeName,
        typeLevel: treeNode.typeLevel,
        legalEntityRefId: activeLegalEntityId || null,
        parentRefId: null,
        parentName: null,
        depth: treeNode.depth,
        hierarchyPath: treeNode.hierarchyPath,
        managerRefId: treeNode.managerRefId,
        managerCode: treeNode.managerCode,
        managerTitle: treeNode.managerTitle,
        isActive: treeNode.isActive,
        activeChildCount: treeNode.children.length,
      });
    },
    [ouSummaryMap, treeNodeMap, activeLegalEntityId],
  );

  const openCreatePosition = useCallback(
    (orgUnitRefId = '', legalEntityRefId = activeLegalEntityId, reportsToRefId = '') => {
      const resolvedLe = legalEntityRefId || activeLegalEntityId;
      setPosDialog({
        open: true,
        editingRefId: null,
        prefillLegalEntityRefId: resolvedLe,
        prefillOrgUnitRefId: orgUnitRefId,
        prefillReportsToRefId: reportsToRefId,
        initialValues: {
          ...INITIAL_POSITION_FORM,
          legalEntityRefId: resolvedLe,
          orgUnitRefId,
          reportsToRefId,
        },
      });
    },
    [activeLegalEntityId],
  );

  const openEditPosition = useCallback(
    (refId: string) => {
      const summary = positionMap.get(refId);
      const cachedDetail = positionDetailsMap.get(refId);
      setPosDialog({
        open: true,
        editingRefId: refId,
        prefillLegalEntityRefId: '',
        prefillOrgUnitRefId: '',
        prefillReportsToRefId: '',
        initialValues: cachedDetail
          ? {
              legalEntityRefId: cachedDetail.legalEntityRefId,
              orgUnitRefId: cachedDetail.orgUnitRefId ?? '',
              jobRefId: cachedDetail.job.refId,
              jobGradeRefId: cachedDetail.jobGrade.refId,
              costCenterRefId: cachedDetail.costCenter?.refId ?? '',
              reportsToRefId: cachedDetail.reportsTo?.refId ?? '',
              dottedLineRefId: cachedDetail.dottedLine?.refId ?? '',
              code: cachedDetail.code,
              title: cachedDetail.title,
              intlTitle: cachedDetail.intlTitle,
              headcount: String(cachedDetail.headcount),
              isLeadership: cachedDetail.isLeadership,
              isActive: cachedDetail.isActive,
              description: cachedDetail.description ?? '',
            }
          : {
              ...INITIAL_POSITION_FORM,
              legalEntityRefId: summary?.legalEntityRefId ?? activeLegalEntityId,
              orgUnitRefId: summary?.orgUnitRefId ?? '',
              reportsToRefId: summary?.reportsToRefId ?? '',
              code: summary?.code ?? '',
              title: summary?.title ?? '',
              intlTitle: summary?.intlTitle ?? '',
              headcount: String(summary?.headcount ?? 1),
              isLeadership: summary?.isLeadership ?? false,
              isActive: summary?.isActive ?? true,
            },
      });
    },
    [positionMap, positionDetailsMap, activeLegalEntityId],
  );

  const openMoveReporting = useCallback(
    (refId: string) => {
      const pos = positionMap.get(refId);
      if (pos) setMoveReportingTarget(pos);
    },
    [positionMap],
  );

  const handleToggleOuCollapse = useCallback((ouRefId: string) => {
    setCollapsedOuIds((prev) => {
      const next = new Set(prev);
      if (next.has(ouRefId)) next.delete(ouRefId);
      else next.add(ouRefId);
      return next;
    });
  }, []);

  const handleTogglePositionsCollapse = useCallback((ouRefId: string) => {
    setCollapsedPositionBranchOuIds((prev) => {
      const next = new Set(prev);
      if (next.has(ouRefId)) next.delete(ouRefId);
      else next.add(ouRefId);
      return next;
    });
  }, []);

  const handleToggleSubordinatesCollapse = useCallback((positionRefId: string) => {
    setCollapsedPositionIds((prev) => {
      const next = new Set(prev);
      if (next.has(positionRefId)) next.delete(positionRefId);
      else next.add(positionRefId);
      return next;
    });
  }, []);

  const panToNodeId = useCallback(
    (nodeId: string) => {
      const internal = getInternalNode(nodeId);
      const node = getNode(nodeId);
      if (!node) return;
      const absPos = internal?.internals.positionAbsolute ?? node.position;
      const w =
        internal?.measured.width ??
        (typeof node.style?.width === 'number' ? node.style.width : undefined) ??
        288;
      const h =
        internal?.measured.height ??
        (typeof node.style?.height === 'number' ? node.style.height : undefined) ??
        180;
      void setCenter(absPos.x + w / 2, absPos.y + h / 2, {
        zoom: Math.min(1, node.type === 'ouBlock' ? 0.85 : 1),
        duration: 300,
      });
    },
    [getInternalNode, getNode, setCenter],
  );

  const handleInspectOu = useCallback(
    (refId: string) => {
      setSelectedNodeId(`ou:${refId}`);
      setSelectedOuRefId(refId);
      setSelectedPositionRefId(null);
      updateSearch({ inspectId: refId, kind: 'ou' }, false);
    },
    [updateSearch],
  );

  const handleInspectPosition = useCallback(
    (refId: string) => {
      setSelectedNodeId(`pos:${refId}:primary`);
      setSelectedPositionRefId(refId);
      setSelectedOuRefId(null);
      updateSearch({ inspectId: refId, kind: 'position' }, false);
    },
    [updateSearch],
  );

  const handleJumpToTwin = useCallback(
    (twinNodeId: string, positionRefId: string) => {
      setSelectedNodeId(twinNodeId);
      setSelectedPositionRefId(positionRefId);
      setSelectedOuRefId(null);
      panToNodeId(twinNodeId);
    },
    [panToNodeId],
  );

  const handleUnlinkDottedLine = useCallback(
    (positionRefId: string) => {
      const pos = positionMap.get(positionRefId);
      if (pos) setUnlinkDottedTarget(pos);
    },
    [positionMap],
  );

  const focusOuRefId = search.orgUnitRefId ?? '';

  const handleFocusOu = useCallback(
    (ouRefId: string) => {
      applyFilterPatch({ orgUnitRefId: ouRefId || undefined });
      if (ouRefId) {
        setCollapsedOuIds((prev) => {
          if (!prev.has(ouRefId)) return prev;
          const next = new Set(prev);
          next.delete(ouRefId);
          return next;
        });
      }
    },
    [applyFilterPatch],
  );

  // Smart initial expansion per Legal Entity + Inactive filter
  const initializedScopeKeyRef = useRef<string>('');
  useEffect(() => {
    if (!activeLegalEntityId || treeQuery.isLoading || positionsQuery.isLoading) return;
    if (treeRoots.length === 0) return;
    const scopeKey = `${activeLegalEntityId}:${String(showInactive)}`;
    if (initializedScopeKeyRef.current === scopeKey) return;
    initializedScopeKeyRef.current = scopeKey;
    const initial = computeInitialCollapseState(treeRoots, positions);
    setCollapsedOuIds(initial.collapsedOuIds);
    setCollapsedPositionBranchOuIds(initial.collapsedPositionBranchOuIds);
    setCollapsedPositionIds(new Set());
  }, [activeLegalEntityId, showInactive, treeQuery.isLoading, positionsQuery.isLoading, treeRoots, positions]);

  const handleExpandOneLevel = useCallback(() => {
    if (collapsedOuIds.size > 0) {
      let minDepth = Number.POSITIVE_INFINITY;
      for (const refId of collapsedOuIds) {
        const node = treeNodeMap.get(refId);
        if (node) minDepth = Math.min(minDepth, Number(node.depth) || 0);
      }
      if (Number.isFinite(minDepth)) {
        setCollapsedOuIds((prev) => {
          const next = new Set(prev);
          for (const refId of prev) {
            const node = treeNodeMap.get(refId);
            if (node && (Number(node.depth) || 0) <= minDepth) {
              next.delete(refId);
            }
          }
          return next;
        });
        return;
      }
    }

    if (collapsedPositionBranchOuIds.size > 0) {
      let minDepth = Number.POSITIVE_INFINITY;
      for (const refId of collapsedPositionBranchOuIds) {
        const node = treeNodeMap.get(refId);
        if (node) minDepth = Math.min(minDepth, Number(node.depth) || 0);
      }
      if (Number.isFinite(minDepth)) {
        setCollapsedPositionBranchOuIds((prev) => {
          const next = new Set(prev);
          for (const refId of prev) {
            const node = treeNodeMap.get(refId);
            if (node && (Number(node.depth) || 0) <= minDepth) {
              next.delete(refId);
            }
          }
          return next;
        });
      }
    }
  }, [collapsedOuIds, collapsedPositionBranchOuIds, treeNodeMap]);

  const handleCollapseAllOus = useCallback(() => {
    const collapsibleOus = new Set<string>();
    for (const [refId, node] of treeNodeMap) {
      if (node.children.length > 0) {
        collapsibleOus.add(refId);
      }
    }
    setCollapsedOuIds(collapsibleOus);
    setCollapsedPositionBranchOuIds(new Set(Array.from(treeNodeMap.keys())));
  }, [treeNodeMap]);

  const breadcrumbItems = useMemo(
    () => buildOuBreadcrumbPath(treeRoots, focusOuRefId),
    [treeRoots, focusOuRefId],
  );

  const graphCallbacks = useMemo(
    () => ({
      onInspectOu: handleInspectOu,
      onEditOu: openEditOu,
      onMoveOu: openMoveOu,
      onCreateChildOu: (parentRefId: string, legalEntityRefId: string | null) =>
        openCreateOu(parentRefId, legalEntityRefId ?? activeLegalEntityId),
      onCreatePositionInOu: (ouRefId: string, legalEntityRefId: string | null) =>
        openCreatePosition(ouRefId, legalEntityRefId ?? activeLegalEntityId),
      onToggleOuCollapse: handleToggleOuCollapse,
      onTogglePositionsCollapse: handleTogglePositionsCollapse,
      onFocusOu: handleFocusOu,
      onInspectPosition: handleInspectPosition,
      onEditPosition: openEditPosition,
      onMovePositionReporting: openMoveReporting,
      onCreateDirectReport: (
        managerPosRefId: string,
        orgUnitRefId: string | null,
        legalEntityRefId: string,
      ) => openCreatePosition(orgUnitRefId ?? '', legalEntityRefId, managerPosRefId),
      onUnlinkDottedLine: handleUnlinkDottedLine,
      onJumpToTwin: handleJumpToTwin,
      onJumpToNode: handleJumpToTwin,
      onToggleSubordinatesCollapse: handleToggleSubordinatesCollapse,
      onHoverNode: setHoveredNodeId,
    }),
    [
      handleInspectOu,
      openEditOu,
      openMoveOu,
      openCreateOu,
      openCreatePosition,
      activeLegalEntityId,
      handleToggleOuCollapse,
      handleTogglePositionsCollapse,
      handleFocusOu,
      handleInspectPosition,
      openEditPosition,
      openMoveReporting,
      handleUnlinkDottedLine,
      handleJumpToTwin,
      handleToggleSubordinatesCollapse,
    ],
  );

  const forestResult = useMemo(
    () =>
      buildOrgChartLogicalForest({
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
        highlightQuery: keyword,
        selectedNodeId,
        selectedOuRefId,
        selectedPositionRefId,
        hoveredNodeId,
        permissions: {
          canCreateOu,
          canUpdateOu,
          canCreatePosition,
          canUpdatePosition,
        },
        callbacks: graphCallbacks,
      }),
    [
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
      keyword,
      selectedNodeId,
      selectedOuRefId,
      selectedPositionRefId,
      hoveredNodeId,
      canCreateOu,
      canUpdateOu,
      canCreatePosition,
      canUpdatePosition,
      graphCallbacks,
    ],
  );

  const { nodes: layoutNodes, edges: layoutEdges } = useMemo(
    () =>
      layoutOrgChartForest(
        forestResult.roots,
        forestResult.crossOuOverlayEdges,
        direction,
        density,
      ),
    [forestResult.roots, forestResult.crossOuOverlayEdges, direction, density],
  );

  const [nodes, setNodes, onNodesChange] = useNodesState<OrgChartFlowNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<OrgChartFlowEdge>([]);

  useEffect(() => {
    setNodes(layoutNodes);
    setEdges(layoutEdges);
  }, [layoutNodes, layoutEdges, setNodes, setEdges]);

  // One-shot fitView on legalEntity / focusOu / direction / showPositions transitions after dotted hydration & measurement settle
  const fitKey = `${activeLegalEntityId}:${focusOuRefId}:${direction}:${String(showPositions)}:${String(showDottedLines)}`;
  const lastFittedKeyRef = useRef<string>('');

  useEffect(() => {
    if (isHydratingDottedLines || !nodesInitialized || nodes.length === 0) return;
    if (lastFittedKeyRef.current === fitKey) return;
    const timer = window.setTimeout(() => {
      lastFittedKeyRef.current = fitKey;
      void fitView({ padding: 0.1, minZoom: 0.18, maxZoom: 1, duration: 200 });
    }, 50);
    return () => window.clearTimeout(timer);
  }, [isHydratingDottedLines, nodesInitialized, nodes.length, fitKey, fitView]);

  // Keep search match index bounded
  useEffect(() => {
    setActiveMatchIndex(0);
  }, [keyword, activeLegalEntityId, focusOuRefId]);

  // Keyboard shortcuts: / (search), F (fitView), Esc (clear selection / exit focus)
  const hasModalOpen =
    ouDialog.open ||
    posDialog.open ||
    Boolean(moveOuTarget) ||
    Boolean(moveReportingTarget) ||
    Boolean(pendingConnection) ||
    Boolean(deleteTarget) ||
    Boolean(unlinkDottedTarget);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (hasModalOpen || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target?.isContentEditable) {
        if (event.key === 'Escape' && target === searchInputRef.current) {
          searchInputRef.current?.blur();
        }
        return;
      }

      if (event.key === '/') {
        event.preventDefault();
        searchInputRef.current?.focus();
        return;
      }
      if (event.key === 'f' || event.key === 'F') {
        event.preventDefault();
        void fitView({ padding: 0.1, minZoom: 0.18, maxZoom: 1, duration: 240 });
        return;
      }
      if (event.key === 'Escape') {
        if (selectedNodeId || selectedOuRefId || selectedPositionRefId) {
          setSelectedNodeId(null);
          setSelectedOuRefId(null);
          setSelectedPositionRefId(null);
        } else if (focusOuRefId) {
          applyFilterPatch({ orgUnitRefId: undefined });
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    hasModalOpen,
    fitView,
    selectedNodeId,
    selectedOuRefId,
    selectedPositionRefId,
    focusOuRefId,
    applyFilterPatch,
  ]);

  const handleNextMatch = useCallback(() => {
    if (forestResult.matchedNodeIds.length === 0) return;
    const nextIdx = (activeMatchIndex + 1) % forestResult.matchedNodeIds.length;
    setActiveMatchIndex(nextIdx);
    const targetNodeId = forestResult.matchedNodeIds[nextIdx];
    if (targetNodeId) {
      setSelectedNodeId(targetNodeId);
      panToNodeId(targetNodeId);
    }
  }, [activeMatchIndex, forestResult.matchedNodeIds, panToNodeId]);

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!canConnect) return;

      const sourceOu = parseOuNodeId(connection.source);
      const targetOu = parseOuNodeId(connection.target);
      if (sourceOu && targetOu) {
        if (!canUpdateOu) {
          toast.error('You do not have permission to move organization units');
          return;
        }
        if (sourceOu === targetOu) return;
        const blocked = collectDescendantIds(targetOu, allOus);
        if (blocked.has(sourceOu)) {
          toast.error('Circular OU parent reference is not allowed');
          return;
        }
        setPendingConnection({
          kind: 'move-ou',
          sourceParentOuRefId: sourceOu,
          targetChildOuRefId: targetOu,
        });
        return;
      }

      const sourcePos = parsePrimaryPosNodeId(connection.source);
      const targetPos = parsePrimaryPosNodeId(connection.target);
      if (sourcePos && targetPos) {
        if (!canUpdatePosition) {
          toast.error('You do not have permission to update position reporting lines');
          return;
        }
        if (sourcePos === targetPos) return;

        const manager = positionMap.get(sourcePos);
        const subordinate = positionMap.get(targetPos);
        if (!manager || !subordinate) return;

        if (connection.sourceHandle === 'pos-dotted-out') {
          if (subordinate.reportsToRefId === manager.refId) {
            toast.error('Dotted-line manager cannot be the same as primary manager');
            return;
          }
          setPendingConnection({
            kind: 'move-position-dotted',
            dottedManagerPosRefId: manager.refId,
            subordinatePosRefId: subordinate.refId,
          });
          return;
        }

        const blocked = collectPositionSubordinateIds(subordinate.refId, positions);
        if (blocked.has(manager.refId)) {
          toast.error('Circular primary reporting line is not allowed');
          return;
        }
        if (!manager.orgUnitRefId) {
          toast.error('Manager position must belong to an Organization Unit first');
          return;
        }
        setPendingConnection({
          kind: 'move-position-primary',
          managerPosRefId: manager.refId,
          subordinatePosRefId: subordinate.refId,
          requiresOuMove: manager.orgUnitRefId !== subordinate.orgUnitRefId,
          targetOrgUnitRefId: manager.orgUnitRefId,
        });
        return;
      }

      toast.info(
        'Connect an OU to a child OU to re-parent, or a Primary Position to another Primary Position to move reporting lines.',
      );
    },
    [canConnect, canUpdateOu, canUpdatePosition, allOus, positionMap, positions],
  );

  const handleConfirmCanvasConnection = async () => {
    if (!pendingConnection) return;
    if (pendingConnection.kind === 'move-ou') {
      mutations.moveOu.mutate(
        {
          path: { refId: pendingConnection.targetChildOuRefId },
          body: { parentRefId: pendingConnection.sourceParentOuRefId },
        },
        {
          onSuccess: () => setPendingConnection(null),
        },
      );
      return;
    }

    if (pendingConnection.kind === 'move-position-primary') {
      const ok = await mutations.movePositionReportingLine({
        positionRefId: pendingConnection.subordinatePosRefId,
        orgUnitRefId: pendingConnection.targetOrgUnitRefId,
        reportsToRefId: pendingConnection.managerPosRefId,
      });
      if (ok) setPendingConnection(null);
      return;
    }

    const ok = await mutations.movePositionReportingLine({
      positionRefId: pendingConnection.subordinatePosRefId,
      dottedLineRefId: pendingConnection.dottedManagerPosRefId,
    });
    if (ok) setPendingConnection(null);
  };

  const isLoadingCanvas =
    Boolean(activeLegalEntityId) && (treeQuery.isLoading || positionsQuery.isLoading);
  const hasCanvasError = treeQuery.isError || positionsQuery.isError;

  return (
    <PageShell>
      <PageHeader
        eyebrow={eyebrow}
        title={menu.title}
        description="Visualize Organization Units, nested Position reporting trees, dotted-line twin nodes, and manage hierarchy changes interactively."
        meta={
          <OrgHeaderMeta
            countLabel={`${forestResult.totalVisibleOus} OUs · ${forestResult.totalVisiblePositions} positions`}
            sectionTitle={sectionTitle}
          />
        }
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <OrgCopyLinkButton onClick={copyDeepLink} />
            <Can I="create" a="OrganizationUnit">
              <Button
                size="sm"
                variant="outline"
                disabled={isImpersonating}
                onClick={() => openCreateOu('', activeLegalEntityId)}
              >
                <FolderPlus className="size-3.5" />
                <span>New OU</span>
              </Button>
            </Can>
            <Can I="create" a="Position">
              <Button
                size="sm"
                disabled={isImpersonating}
                onClick={() => openCreatePosition('', activeLegalEntityId)}
              >
                <Plus className="size-3.5" />
                <span>New Position</span>
              </Button>
            </Can>
          </div>
        }
      />

      <Panel bodyClassName="p-0">
        <OrgChartToolbar
          legalEntities={legalEntities}
          activeLegalEntityId={activeLegalEntityId}
          onSelectLegalEntity={(refId) => {
            setCollapsedOuIds(new Set());
            setCollapsedPositionBranchOuIds(new Set());
            setCollapsedPositionIds(new Set());
            applyFilterPatch({ legalEntityRefId: refId || undefined, orgUnitRefId: undefined });
          }}
          focusOuOptions={legalEntityOus}
          focusOuRefId={focusOuRefId}
          onSelectFocusOu={(refId) => applyFilterPatch({ orgUnitRefId: refId || undefined })}
          keyword={keyword}
          onKeywordChange={setKeyword}
          searchInputRef={searchInputRef}
          matchCount={forestResult.matchedNodeIds.length}
          activeMatchIndex={activeMatchIndex}
          onNextMatch={handleNextMatch}
          showPositions={showPositions}
          onToggleShowPositions={() => setShowPositions((prev) => !prev)}
          showDottedLines={showDottedLines}
          onToggleShowDottedLines={() => setShowDottedLines((prev) => !prev)}
          showInactive={showInactive}
          onToggleShowInactive={() => setShowInactive((prev) => !prev)}
          direction={direction}
          onChangeDirection={setDirection}
          onExpandAll={() => {
            setCollapsedOuIds(new Set());
            setCollapsedPositionBranchOuIds(new Set());
            setCollapsedPositionIds(new Set());
            setShowPositions(true);
          }}
          onExpandOneLevel={handleExpandOneLevel}
          onCollapseAllOus={handleCollapseAllOus}
          onCollapseAllPositions={() => {
            setCollapsedPositionBranchOuIds(
              new Set(Array.from(treeNodeMap.keys())),
            );
          }}
          onFitView={() =>
            void fitView({ padding: 0.1, minZoom: 0.18, maxZoom: 1, duration: 240 })
          }
          onRefresh={refetchAll}
          isRefreshing={treeQuery.isFetching || positionsQuery.isFetching}
          unassignedPositionsCount={forestResult.unassignedPositionsCount}
          onOpenPositionsDirectory={() =>
            void navigate({
              to: '/$moduleId/$menuId',
              params: { moduleId: 'organization', menuId: 'positions' },
              search: {
                section: 'common',
                legalEntityRefId: activeLegalEntityId || undefined,
              },
            })
          }
          canConnect={canConnect}
        />

        <OrgChartBreadcrumbs items={breadcrumbItems} onSelectFocusOu={handleFocusOu} />

        <div className="relative h-[62vh] min-h-[420px] w-full bg-background sm:h-[64vh] lg:h-[calc(100dvh-21.5rem)] lg:min-h-[480px]">
          {!activeLegalEntityId && !data.legalEntitiesQuery.isLoading ? (
            <EmptyState
              icon="Building2"
              title="No legal entity found"
              body="Create a legal entity first to start building its Organization Unit and Position chart."
              action={
                <Button
                  size="sm"
                  onClick={() =>
                    void navigate({
                      to: '/$moduleId/$menuId',
                      params: { moduleId: 'organization', menuId: 'legal-entities' },
                      search: { section: 'common', action: 'create' },
                    })
                  }
                >
                  Open Legal Entities
                </Button>
              }
            />
          ) : isLoadingCanvas ? (
            <div className="grid h-full place-items-center p-6">
              <div className="w-full max-w-md space-y-3">
                <Skeleton className="mx-auto h-32 w-72 rounded-xl" />
                <div className="grid grid-cols-2 gap-4">
                  <Skeleton className="h-28 rounded-xl" />
                  <Skeleton className="h-28 rounded-xl" />
                </div>
              </div>
            </div>
          ) : hasCanvasError ? (
            <EmptyState
              icon="TriangleAlert"
              title="Unable to load organization chart"
              body="There was an error fetching organization units or positions."
              action={
                <Button size="sm" variant="outline" onClick={refetchAll}>
                  Retry
                </Button>
              }
            />
          ) : nodes.length === 0 ? (
            <EmptyState
              icon="Network"
              title="No organization units in this legal entity"
              body="Create your root Organization Unit to start building the hierarchy and position tree."
              action={
                canCreateOu ? (
                  <Button size="sm" onClick={() => openCreateOu('', activeLegalEntityId)}>
                    <UserPlus className="size-3.5" />
                    Create Root OU
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <ReactFlow<OrgChartFlowNode, OrgChartFlowEdge>
              nodes={nodes}
              edges={edges}
              onNodesChange={onNodesChange}
              onEdgesChange={onEdgesChange}
              nodeTypes={NODE_TYPES}
              edgeTypes={EDGE_TYPES}
              minZoom={0.18}
              maxZoom={1.75}
              nodesDraggable={false}
              nodesConnectable={canConnect}
              elementsSelectable
              elevateNodesOnSelect={false}
              onConnect={handleConnect}
              onNodeClick={(_event, node) => {
                setSelectedNodeId(node.id);
                if (node.data.nodeKind === 'ou') {
                  setSelectedOuRefId(node.data.refId);
                  setSelectedPositionRefId(null);
                  updateSearch({ inspectId: node.data.refId, kind: 'ou' }, false);
                } else {
                  setSelectedPositionRefId(node.data.refId);
                  setSelectedOuRefId(null);
                  updateSearch({ inspectId: node.data.refId, kind: 'position' }, false);
                }
              }}
              onPaneClick={() => {
                setSelectedNodeId(null);
                setSelectedOuRefId(null);
                setSelectedPositionRefId(null);
              }}
              proOptions={{ hideAttribution: true }}
            >
              <Background gap={20} size={1} />
              <Controls showInteractive={false} />
              <MiniMap className="hidden sm:block" pannable zoomable />
            </ReactFlow>
          )}

          {/* Floating Status Pill */}
          {nodes.length > 0 ? (
            <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap items-center gap-1.5">
              <Badge
                variant="outline"
                className="bg-card/90 text-[10px] font-medium normal-case tracking-normal backdrop-blur-xs tabular"
              >
                {forestResult.totalVisibleOus} OUs · {forestResult.totalVisiblePositions} Positions
                {forestResult.totalVisibleDottedTwins > 0
                  ? ` · ${forestResult.totalVisibleDottedTwins} Dotted Twins`
                  : ''}
              </Badge>
              {isHydratingDottedLines ? (
                <Badge
                  variant="secondary"
                  className="bg-card/90 text-[10px] font-normal normal-case tracking-normal backdrop-blur-xs"
                >
                  <Loader2 className="size-3 animate-spin" />
                  <span>Syncing dotted lines…</span>
                </Badge>
              ) : null}
              {!canConnect ? (
                <Badge
                  variant="outline"
                  className="bg-card/90 text-[10px] font-normal normal-case tracking-normal backdrop-blur-xs"
                >
                  <Lock className="size-3" />
                  <span>Read-only</span>
                </Badge>
              ) : null}
            </div>
          ) : null}
        </div>
      </Panel>

      {/* Dual-Mode Inspect Sheet */}
      <OrgChartInspectSheet
        scope={scope}
        inspectId={inspectId}
        inspectKind={inspectKind}
        ouSummaryMap={ouSummaryMap}
        costCenterMap={costCenterMap}
        allPositions={positions}
        positionDetailsMap={positionDetailsMap}
        vacancyMap={vacancyMap}
        nonPoolManagerOptions={nonPoolManagerOptions}
        onClose={() => updateSearch({ inspectId: undefined, kind: undefined }, true)}
        onCopyDeepLink={copyDeepLink}
        onInspectOu={handleInspectOu}
        onFocusOu={handleFocusOu}
        onInspectPosition={handleInspectPosition}
        onEditOu={openEditOu}
        onMoveOu={openMoveOu}
        onCreateChildOu={(parentRefId, leId) =>
          openCreateOu(parentRefId, leId ?? activeLegalEntityId)
        }
        onCreatePositionInOu={(ouRefId, leId) =>
          openCreatePosition(ouRefId, leId ?? activeLegalEntityId)
        }
        onAssignOuManager={(ouRefId, managerRefId) =>
          mutations.assignOuManager.mutate({
            path: { refId: ouRefId },
            body: { managerRefId, allowExternalManager: false },
          })
        }
        onToggleOuActive={(ouRefId, currentlyActive) =>
          currentlyActive
            ? mutations.deactivateOu.mutate({ path: { refId: ouRefId } })
            : mutations.activateOu.mutate({ path: { refId: ouRefId } })
        }
        onEditPosition={openEditPosition}
        onMovePositionReporting={openMoveReporting}
        onCreateDirectReport={(managerPosRefId, ouRefId, leId) =>
          openCreatePosition(ouRefId ?? '', leId, managerPosRefId)
        }
        onUnlinkDottedLine={handleUnlinkDottedLine}
        onTogglePositionActive={(posRefId, currentlyActive) =>
          currentlyActive
            ? mutations.deactivatePosition.mutate({ path: { refId: posRefId } })
            : mutations.activatePosition.mutate({ path: { refId: posRefId } })
        }
        onRequestDelete={setDeleteTarget}
        onOpenInDirectory={(kind, refId) =>
          void navigate({
            to: '/$moduleId/$menuId',
            params: {
              moduleId: 'organization',
              menuId: kind === 'ou' ? 'organization-units' : 'positions',
            },
            search: {
              section: 'common',
              legalEntityRefId: activeLegalEntityId || undefined,
              inspectId: refId,
            },
          })
        }
      />

      {/* OU Create / Edit Dialog */}
      <OuChartFormDialog
        scope={scope}
        state={ouDialog}
        onOpenChange={(open) => setOuDialog((prev) => ({ ...prev, open }))}
        allOus={allOus}
        legalEntities={legalEntities}
        unitTypes={unitTypes}
        nonPoolPositions={nonPoolManagerOptions}
        isSaving={mutations.createOu.isPending || mutations.updateOu.isPending}
        onCreate={(body, onDone) => mutations.createOu.mutate({ body }, { onSuccess: onDone })}
        onUpdate={(refId, body, onDone) =>
          mutations.updateOu.mutate({ path: { refId }, body }, { onSuccess: onDone })
        }
      />

      {/* OU Move Parent Dialog */}
      <MoveOuParentDialog
        target={moveOuTarget}
        allOus={allOus}
        isPending={mutations.moveOu.isPending}
        onClose={() => setMoveOuTarget(null)}
        onConfirm={(targetRefId, newParentRefId) => {
          mutations.moveOu.mutate(
            { path: { refId: targetRefId }, body: { parentRefId: newParentRefId } },
            { onSuccess: () => setMoveOuTarget(null) },
          );
        }}
      />

      {/* Position Create / Edit Dialog */}
      <PositionChartFormDialog
        scope={scope}
        state={posDialog}
        onOpenChange={(open) => setPosDialog((prev) => ({ ...prev, open }))}
        legalEntities={legalEntities}
        allOus={allOus}
        allPositions={positions}
        jobs={jobs}
        grades={grades}
        isSaving={mutations.createPosition.isPending || mutations.updatePosition.isPending}
        onCreate={(body, onDone) =>
          mutations.createPosition.mutate({ body }, { onSuccess: onDone })
        }
        onUpdate={(refId, body, onDone) =>
          mutations.updatePosition.mutate({ path: { refId }, body }, { onSuccess: onDone })
        }
      />

      {/* Position Quick Move Reporting Line Dialog */}
      <MovePositionReportingDialog
        scope={scope}
        target={moveReportingTarget}
        allOus={allOus}
        allPositions={positions}
        initialDottedLineRefId={
          moveReportingTarget
            ? (positionDetailsMap.get(moveReportingTarget.refId)?.dottedLine?.refId ?? null)
            : null
        }
        isPending={mutations.moveReporting.isPending}
        onClose={() => setMoveReportingTarget(null)}
        onConfirm={async (payload) => {
          const ok = await mutations.movePositionReportingLine(payload);
          if (ok) setMoveReportingTarget(null);
        }}
      />

      {/* Canvas Drag-to-Connect Confirm Dialog */}
      <CanvasConnectionConfirmDialog
        pending={pendingConnection}
        ouMap={ouSummaryMap}
        positionMap={positionMap}
        isPending={mutations.moveOu.isPending || mutations.moveReporting.isPending}
        onClose={() => setPendingConnection(null)}
        onConfirm={() => void handleConfirmCanvasConnection()}
      />

      {/* Unlink Dotted-Line Confirmation Dialog */}
      <ConfirmActionDialog
        open={Boolean(unlinkDottedTarget)}
        onOpenChange={(open) => !open && setUnlinkDottedTarget(null)}
        title="Unlink Dotted Reporting Line"
        description={`Remove dotted-line reporting for "${unlinkDottedTarget?.code ?? ''} · ${unlinkDottedTarget?.title ?? ''}"? The Primary position node will remain intact.`}
        confirmLabel="Unlink"
        isPending={mutations.moveReporting.isPending}
        onConfirm={async () => {
          if (!unlinkDottedTarget) return;
          const ok = await mutations.movePositionReportingLine({
            positionRefId: unlinkDottedTarget.refId,
            dottedLineRefId: null,
          });
          if (ok) setUnlinkDottedTarget(null);
        }}
      />

      {/* Delete OU / Position Confirmation Dialog */}
      <OrgChartDeleteDialog
        target={deleteTarget}
        isPending={mutations.deleteOu.isPending || mutations.deletePosition.isPending}
        onClose={() => setDeleteTarget(null)}
        onConfirm={(target) => {
          const handleDone = () => {
            setDeleteTarget(null);
            if (inspectId === target.refId) {
              updateSearch({ inspectId: undefined, kind: undefined }, true);
            }
          };
          if (target.kind === 'ou') {
            mutations.deleteOu.mutate({ path: { refId: target.refId } }, { onSuccess: handleDone });
          } else {
            mutations.deletePosition.mutate(
              { path: { refId: target.refId } },
              { onSuccess: handleDone },
            );
          }
        }}
      />
    </PageShell>
  );
}
