import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  addEdge,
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
  type Edge,
} from '@xyflow/react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  Code2,
  Download,
  History,
  LayoutGrid,
  PanelLeft,
  PanelRight,
  Play,
  RefreshCw,
  Rocket,
  RotateCcw,
  Save,
  Undo2,
  Upload,
} from 'lucide-react';
import { useHotkeys } from 'react-hotkeys-hook';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/core/components/ui/dropdown-menu';
import { Input } from '@/core/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/core/components/ui/sheet';
import { Skeleton } from '@/core/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import { Textarea } from '@/core/components/ui/textarea';
import { useAutoDraftForm } from '@/core/hooks/use-auto-draft-form';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import { useNavigationMemoryStore } from '@/core/store/use-navigation-memory-store';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { formatDate } from '@/core/utils/format';
import {
  activationStrategiesQueryOptions,
  activityCommitStrategiesQueryOptions,
  activityDescriptorsQueryOptions,
  definitionLabelsQueryOptions,
  deleteWorkflowVersionMutationOptions,
  expressionDescriptorsQueryOptions,
  incidentStrategiesQueryOptions,
  logPersistenceStrategiesQueryOptions,
  retractWorkflowDefinitionMutationOptions,
  revertWorkflowVersionMutationOptions,
  saveWorkflowDefinitionMutationOptions,
  storageDriversQueryOptions,
  updateDefinitionLabelsMutationOptions,
  variableTypesQueryOptions,
  workflowCommitStrategiesQueryOptions,
  workflowDefinitionByDefinitionIdQueryOptions,
  workflowDefinitionByIdQueryOptions,
  workflowDefinitionVersionsQueryOptions,
  workflowLabelsListQueryOptions,
} from '@/modules/workflows/api/elsa-api';
import { ACTIVITY_DRAG_MIME, ActivityPalette } from '@/modules/workflows/components/activity-palette';
import { ActivityPropertyForm } from '@/modules/workflows/components/activity-property-form';
import { ElsaActivityNode } from '@/modules/workflows/components/elsa-activity-node';
import { ElsaConnectionEdge } from '@/modules/workflows/components/elsa-connection-edge';
import { LabeledGroupNode } from '@/modules/workflows/components/labeled-group-node';
import { WorkflowConfirmDialog } from '@/modules/workflows/components/workflow-confirm-dialog';
import { WorkflowExecuteDialog } from '@/modules/workflows/components/workflow-execute-dialog';
import { WorkflowSettingsPanel } from '@/modules/workflows/components/workflow-settings-panel';
import { WorkflowVariablesPanel } from '@/modules/workflows/components/workflow-variables-panel';
import {
  scopedWorkflowQueryOptions,
  useWorkflowInvalidate,
  useWorkflowScope,
} from '@/modules/workflows/hooks/use-workflow-module-state';
import type {
  ActivityDescriptor,
  ElsaConnection,
  ElsaFlowchartActivity,
  ElsaFlowEdgeData,
  ElsaGroupNodeData,
  LinkedWorkflowDefinitionModel,
  WorkflowStudioDraftState,
} from '@/modules/workflows/types/elsa.types';
import {
  addActivityToTree,
  addConnectionInTree,
  buildSaveWorkflowRequest,
  cloneActivityInTree,
  computeNestedAutoLayout,
  createEmptyDraftState,
  deleteActivityInTree,
  deleteEdgeInTree,
  draftStateToReactFlow,
  findActivityInTree,
  flattenActivities,
  modelToDraftState,
  syncActivitiesVariableRefs,
  syncFlowNodesToTree,
  updateActivityInTree,
  type ElsaStudioNode,
} from '@/modules/workflows/utils/flowchart-mapper';

const NODE_TYPES = {
  elsaActivity: ElsaActivityNode,
  labeledGroup: LabeledGroupNode,
};
const EDGE_TYPES = { elsaConnection: ElsaConnectionEdge };

function getNodeAbsolutePosition(
  node: ElsaStudioNode,
  nodeById: Map<string, ElsaStudioNode>,
): { x: number; y: number } {
  let x = node.position.x;
  let y = node.position.y;
  let parentId = node.parentId;
  const visited = new Set<string>([node.id]);
  while (parentId && !visited.has(parentId)) {
    visited.add(parentId);
    const parent = nodeById.get(parentId);
    if (!parent) break;
    x += parent.position.x;
    y += parent.position.y;
    parentId = parent.parentId;
  }
  return { x, y };
}

function getNodeDepth(node: ElsaStudioNode, nodeById: Map<string, ElsaStudioNode>): number {
  let depth = 0;
  let parentId = node.parentId;
  const visited = new Set<string>([node.id]);
  while (parentId && !visited.has(parentId)) {
    visited.add(parentId);
    depth += 1;
    parentId = nodeById.get(parentId)?.parentId;
  }
  return depth;
}

function findDeepestGroupAtPosition(
  flowPos: { x: number; y: number },
  nodes: ElsaStudioNode[],
): {
  containerActivityId: string;
  slotKey?: string;
  localPosition: { x: number; y: number };
} | null {
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  let best: {
    containerActivityId: string;
    slotKey?: string;
    localPosition: { x: number; y: number };
    depth: number;
    area: number;
  } | null = null;

  for (const node of nodes) {
    if (node.type !== 'labeledGroup') continue;
    const gData = node.data as ElsaGroupNodeData;
    if (gData.collapsed) continue;

    const abs = getNodeAbsolutePosition(node, nodeById);
    const width =
      node.measured?.width ??
      node.width ??
      (typeof node.style?.width === 'number' ? node.style.width : 340);
    const height =
      node.measured?.height ??
      node.height ??
      (typeof node.style?.height === 'number' ? node.style.height : 190);

    if (
      flowPos.x >= abs.x &&
      flowPos.x <= abs.x + width &&
      flowPos.y >= abs.y &&
      flowPos.y <= abs.y + height
    ) {
      const depth = getNodeDepth(node, nodeById);
      const area = width * height;
      if (!best || depth > best.depth || (depth === best.depth && area < best.area)) {
        best = {
          containerActivityId: gData.ownerActivityId ?? node.id,
          slotKey: gData.slotKey,
          localPosition: {
            x: Math.max(20, Math.round(flowPos.x - abs.x - 100)),
            y: Math.max(58, Math.round(flowPos.y - abs.y - 30)),
          },
          depth,
          area,
        };
      }
    }
  }

  return best
    ? {
        containerActivityId: best.containerActivityId,
        slotKey: best.slotKey,
        localPosition: best.localPosition,
      }
    : null;
}

function WorkflowStudioCanvasInner({
  workflowId,
  requestedVersion,
}: {
  workflowId: string;
  requestedVersion: string | undefined;
}) {
  const navigate = useNavigate();
  const scope = useWorkflowScope();
  const invalidate = useWorkflowInvalidate();
  const language = useShellConfigStore((state) => state.language);
  const reactFlow = useReactFlow<ElsaStudioNode, Edge<ElsaFlowEdgeData>>();
  const nodesInitialized = useNodesInitialized();
  const isNew = workflowId === 'new';

  const initialStub = useMemo(() => createEmptyDraftState(workflowId), [workflowId]);
  const [draft, setDraft] = useState<WorkflowStudioDraftState>(initialStub);
  const [baselineDraft, setBaselineDraft] = useState<WorkflowStudioDraftState>(initialStub);
  const [nodes, setNodes, onNodesChange] = useNodesState<ElsaStudioNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge<ElsaFlowEdgeData>>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [collapsedGroupIds, setCollapsedGroupIds] = useState<Set<string>>(() => new Set());
  const [inspectorTab, setInspectorTab] = useState<'activity' | 'variables' | 'settings'>('activity');
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonEditorText, setJsonEditorText] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [executeOpen, setExecuteOpen] = useState(false);
  const [deleteVersionTarget, setDeleteVersionTarget] = useState<number | null>(null);

  const hydratedServerKeyRef = useRef<string | null>(null);
  const hydratedLabelsKeyRef = useRef<string | null>(null);
  const restoredDraftRef = useRef(false);
  const [isHydrated, setIsHydrated] = useState(isNew);
  const [fitViewTick, setFitViewTick] = useState(0);

  // Catalog Queries
  const descriptorsQuery = useQuery(
    scopedWorkflowQueryOptions(scope, activityDescriptorsQueryOptions()),
  );
  const variableTypesQuery = useQuery(
    scopedWorkflowQueryOptions(scope, variableTypesQueryOptions()),
  );
  const storageDriversQuery = useQuery(
    scopedWorkflowQueryOptions(scope, storageDriversQueryOptions()),
  );
  const expressionDescriptorsQuery = useQuery(
    scopedWorkflowQueryOptions(scope, expressionDescriptorsQueryOptions()),
  );
  const activationStrategiesQuery = useQuery(
    scopedWorkflowQueryOptions(scope, activationStrategiesQueryOptions()),
  );
  const incidentStrategiesQuery = useQuery(
    scopedWorkflowQueryOptions(scope, incidentStrategiesQueryOptions()),
  );
  const wfCommitStrategiesQuery = useQuery(
    scopedWorkflowQueryOptions(scope, workflowCommitStrategiesQueryOptions()),
  );
  const actCommitStrategiesQuery = useQuery(
    scopedWorkflowQueryOptions(scope, activityCommitStrategiesQueryOptions()),
  );
  const logPersistenceQuery = useQuery(
    scopedWorkflowQueryOptions(scope, logPersistenceStrategiesQueryOptions()),
  );
  const labelsListQuery = useQuery(
    scopedWorkflowQueryOptions(scope, workflowLabelsListQueryOptions()),
  );

  // Latest Definition & Version Catalog
  const latestDefinitionQuery = useQuery({
    ...scopedWorkflowQueryOptions(
      scope,
      workflowDefinitionByDefinitionIdQueryOptions(workflowId, 'Latest'),
    ),
    enabled: !isNew && Boolean(workflowId),
  });

  const versionsQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, workflowDefinitionVersionsQueryOptions(workflowId)),
    enabled: !isNew && Boolean(workflowId),
  });

  const sortedVersions = useMemo(() => {
    const items = versionsQuery.data?.items ?? [];
    return [...items].sort((a, b) => Number(b.version ?? 0) - Number(a.version ?? 0));
  }, [versionsQuery.data]);

  const latestVersionMeta = useMemo(() => {
    return sortedVersions.find((v) => v.isLatest) ?? sortedVersions[0] ?? null;
  }, [sortedVersions]);

  const latestVersionNum = Number(
    latestDefinitionQuery.data?.version ?? latestVersionMeta?.version ?? 1,
  );
  const latestVersionId = latestDefinitionQuery.data?.id ?? latestVersionMeta?.id;

  const parsedReqVer = requestedVersion
    ? Number(String(requestedVersion).replace(/^"|"$/g, '').replace(/^v/i, ''))
    : NaN;
  const requestedVersionNum =
    Number.isFinite(parsedReqVer) && parsedReqVer > 0 ? parsedReqVer : null;

  const isViewingOldVersion = Boolean(
    !isNew &&
      requestedVersionNum !== null &&
      latestVersionNum > 0 &&
      requestedVersionNum !== latestVersionNum,
  );

  const matchedVersionRecord = useMemo(
    () =>
      requestedVersionNum !== null
        ? sortedVersions.find((v) => Number(v.version) === requestedVersionNum) ?? null
        : null,
    [requestedVersionNum, sortedVersions],
  );

  const selectedVersionByIdQuery = useQuery({
    ...scopedWorkflowQueryOptions(
      scope,
      workflowDefinitionByIdQueryOptions(matchedVersionRecord?.id ?? ''),
    ),
    enabled: !isNew && isViewingOldVersion && Boolean(matchedVersionRecord?.id),
  });

  const selectedVersionFallbackQuery = useQuery({
    ...scopedWorkflowQueryOptions(
      scope,
      workflowDefinitionByDefinitionIdQueryOptions(workflowId, String(requestedVersionNum ?? '')),
    ),
    enabled:
      !isNew &&
      isViewingOldVersion &&
      !matchedVersionRecord?.id &&
      requestedVersionNum !== null &&
      versionsQuery.isSuccess,
  });

  const activeDefinition = isViewingOldVersion
    ? (selectedVersionByIdQuery.data ?? selectedVersionFallbackQuery.data)
    : latestDefinitionQuery.data;

  const isLoadingActiveDefinition =
    !isNew &&
    (isViewingOldVersion
      ? selectedVersionByIdQuery.isLoading ||
        (versionsQuery.isLoading && !activeDefinition) ||
        selectedVersionFallbackQuery.isLoading
      : latestDefinitionQuery.isLoading);

  const activeDefinitionError = !isNew
    ? isViewingOldVersion
      ? (selectedVersionByIdQuery.error ?? selectedVersionFallbackQuery.error)
      : latestDefinitionQuery.error
    : null;

  const defVersionId = activeDefinition?.id ?? '';
  const defLabelsQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, definitionLabelsQueryOptions(defVersionId)),
    enabled: Boolean(defVersionId) && !isNew,
  });

  const descriptors = descriptorsQuery.data?.items ?? [];
  const descriptorsMap = useMemo(() => {
    const map = new Map<string, ActivityDescriptor>();
    for (const d of descriptors) {
      if (d.typeName) map.set(d.typeName, d);
    }
    return map;
  }, [descriptors]);

  // IndexedDB Draft Persistence (scoped per workflow + viewed version)
  const draftKey = isViewingOldVersion
    ? `workflow-studio:${workflowId}:v${requestedVersionNum}`
    : `workflow-studio:${workflowId}`;

  const handleRestoreDraft = useCallback(
    (saved: WorkflowStudioDraftState) => {
      if (!isNew && saved.definitionId !== workflowId) return;
      restoredDraftRef.current = true;
      setDraft(saved);
      setIsHydrated(true);
      setFitViewTick((t) => t + 1);
      toast.info('Studio draft restored', {
        description: 'Unsaved flowchart changes were restored from IndexedDB.',
      });
    },
    [isNew, workflowId],
  );

  const autoDraft = useAutoDraftForm<WorkflowStudioDraftState>({
    draftKey,
    values: draft,
    initialValues: baselineDraft,
    onRestore: handleRestoreDraft,
    enabled: isNew || (Boolean(activeDefinition) && isHydrated),
    debounceMs: 450,
  });

  // Reset state cleanly when workflowId or viewed version changes
  useEffect(() => {
    hydratedServerKeyRef.current = null;
    hydratedLabelsKeyRef.current = null;
    restoredDraftRef.current = false;
    setSelectedNodeId(null);
    setCollapsedGroupIds(new Set());
    setIsHydrated(isNew);
    if (isNew) {
      setBaselineDraft(initialStub);
      setDraft(initialStub);
      setFitViewTick((t) => t + 1);
    }
  }, [workflowId, requestedVersionNum, isNew, initialStub]);

  // Hydrate from server once active definition and IndexedDB check settle
  useEffect(() => {
    if (isNew || !activeDefinition) return;
    if (autoDraft.status === 'loading') return;

    const serverKey = `${scope.tenantId ?? 'none'}:${workflowId}:v${activeDefinition.version ?? 1}:${activeDefinition.id ?? 'id'}`;
    if (hydratedServerKeyRef.current === serverKey) return;
    hydratedServerKeyRef.current = serverKey;

    const labelIds = (defLabelsQuery.data ?? []).map((l) => l.id);
    const serverDraft = modelToDraftState(activeDefinition, labelIds);

    // Allow editing when viewing a historical version of an editable workflow;
    // edits save forward to the newest version.
    const effectiveReadonly = Boolean(
      activeDefinition.isSystem ||
        (latestDefinitionQuery.data?.isReadonly ?? (!isViewingOldVersion && serverDraft.isReadonly)),
    );
    const normalizedServerDraft: WorkflowStudioDraftState = {
      ...serverDraft,
      isReadonly: effectiveReadonly,
    };

    setBaselineDraft(normalizedServerDraft);

    if (!restoredDraftRef.current && autoDraft.status !== 'restored') {
      setDraft(normalizedServerDraft);
    }
    setIsHydrated(true);
    setFitViewTick((t) => t + 1);
  }, [
    isNew,
    activeDefinition,
    defLabelsQuery.data,
    scope.tenantId,
    workflowId,
    autoDraft.status,
    isViewingOldVersion,
    latestDefinitionQuery.data?.isReadonly,
  ]);

  // Sync labels once defLabelsQuery resolves after initial definition hydration
  useEffect(() => {
    if (isNew || !defLabelsQuery.data || !defVersionId) return;
    const labelsKey = `${defVersionId}:${defLabelsQuery.data.map((l) => l.id).join(',')}`;
    if (hydratedLabelsKeyRef.current === labelsKey) return;
    hydratedLabelsKeyRef.current = labelsKey;
    const labelIds = defLabelsQuery.data.map((l) => l.id);
    setBaselineDraft((prev) => ({ ...prev, labelIds }));
    if (!restoredDraftRef.current) {
      setDraft((prev) => ({ ...prev, labelIds }));
    }
  }, [isNew, defLabelsQuery.data, defVersionId]);

  const handleToggleCollapseGroup = useCallback((nodeId: string) => {
    setCollapsedGroupIds((prev) => {
      const next = new Set(prev);
      if (next.has(nodeId)) {
        next.delete(nodeId);
      } else {
        next.add(nodeId);
      }
      return next;
    });
  }, []);

  const handleResizeGroup = useCallback((nodeId: string, size: { width: number; height: number }) => {
    setDraft((prev) => {
      const target = findActivityInTree(prev.activities, nodeId);
      if (!target) return prev;
      const updated: ElsaFlowchartActivity = {
        ...target,
        metadata: {
          ...target.metadata,
          designer: {
            ...target.metadata?.designer,
            size: { width: Math.round(size.width), height: Math.round(size.height) },
          },
        },
      };
      return {
        ...prev,
        activities: updateActivityInTree(prev.activities, updated),
      };
    });
  }, []);

  const handleDeleteNode = useCallback(
    (nodeId: string) => {
      setDraft((prev) => {
        const res = deleteActivityInTree(prev.activities, prev.connections, nodeId, descriptorsMap);
        return {
          ...prev,
          activities: res.activities,
          connections: res.connections,
        };
      });
      setSelectedNodeId((prev) => (prev === nodeId ? null : prev));
    },
    [descriptorsMap],
  );

  const handleCloneNode = useCallback(
    (nodeId: string) => {
      if (draft.isReadonly) return;
      const rootFcNodeId = draft.rootNodeId || `${draft.definitionId}:${draft.rootId || 'flowchart'}`;
      let clonedId: string | null = null;
      setDraft((prev) => {
        const res = cloneActivityInTree(prev.activities, nodeId, rootFcNodeId, descriptorsMap);
        if (!res.cloned) return prev;
        clonedId = res.cloned.id;
        return {
          ...prev,
          activities: res.activities,
        };
      });
      if (clonedId) {
        setSelectedNodeId(clonedId);
        setInspectorTab('activity');
        toast.success('Activity cloned');
      }
    },
    [draft.isReadonly, draft.rootNodeId, draft.definitionId, draft.rootId, descriptorsMap],
  );

  const handleDeleteEdge = useCallback(
    (edgeId: string) => {
      setEdges((prevEdges) => {
        const targetEdge = prevEdges.find((e) => e.id === edgeId);
        if (targetEdge) {
          const sourcePort = targetEdge.sourceHandle || targetEdge.data?.sourcePort || 'Done';
          const targetPort = targetEdge.targetHandle || targetEdge.data?.targetPort || 'In';
          setDraft((prev) => {
            const res = deleteEdgeInTree(
              prev.activities,
              prev.connections,
              targetEdge.source,
              sourcePort,
              targetEdge.target,
              targetPort,
              descriptorsMap,
            );
            return {
              ...prev,
              activities: res.activities,
              connections: res.connections,
            };
          });
        }
        return prevEdges.filter((e) => e.id !== edgeId);
      });
    },
    [setEdges, descriptorsMap],
  );

  // Sync draft + descriptors -> React Flow nodes (LabeledGroup + Activity) & edges
  useEffect(() => {
    if (!isHydrated) return;
    const { nodes: mappedNodes, edges: mappedEdges } = draftStateToReactFlow(
      draft,
      descriptorsMap,
      {
        readOnly: draft.isReadonly,
        collapsedGroupIds,
        onToggleCollapse: handleToggleCollapseGroup,
        onDeleteNode: handleDeleteNode,
        onCloneNode: handleCloneNode,
        onDeleteEdge: handleDeleteEdge,
        onResizeGroup: handleResizeGroup,
      },
    );

    setNodes(
      mappedNodes.map((n) => ({
        ...n,
        selected: selectedNodeId ? n.id === selectedNodeId : false,
      })),
    );
    setEdges(mappedEdges);
  }, [
    isHydrated,
    draft,
    descriptorsMap,
    selectedNodeId,
    collapsedGroupIds,
    handleToggleCollapseGroup,
    handleDeleteNode,
    handleCloneNode,
    handleDeleteEdge,
    handleResizeGroup,
    setNodes,
    setEdges,
  ]);

  useEffect(() => {
    if (!isHydrated || !nodesInitialized || fitViewTick === 0 || nodes.length === 0) return;
    const id = window.setTimeout(() => void reactFlow.fitView({ padding: 0.14, duration: 180 }), 60);
    return () => window.clearTimeout(id);
  }, [isHydrated, nodesInitialized, fitViewTick, nodes.length, reactFlow]);

  const syncPositionsToDraft = useCallback(
    (allNodes: ElsaStudioNode[]) => {
      setDraft((prev) => {
        const rootFcNodeId = prev.rootNodeId || `${prev.definitionId}:${prev.rootId || 'flowchart'}`;
        return {
          ...prev,
          activities: syncFlowNodesToTree(prev.activities, allNodes, rootFcNodeId, descriptorsMap),
        };
      });
    },
    [descriptorsMap],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || draft.isReadonly) return;
      const sourcePort = connection.sourceHandle || 'Done';
      const targetPort = connection.targetHandle || 'In';

      const newConn: ElsaConnection = {
        source: { activity: connection.source, port: sourcePort },
        target: { activity: connection.target, port: targetPort },
        vertices: [],
      };

      const res = addConnectionInTree(
        draft.activities,
        draft.connections,
        newConn,
        descriptorsMap,
      );

      if (res.crossScope) {
        toast.warning('Connect activities inside the same container', {
          description: 'Elsa edges must stay within the same flowchart or container scope.',
        });
        return;
      }

      if (!res.added) return;

      setDraft((prev) => ({
        ...prev,
        activities: res.activities,
        connections: res.connections,
      }));

      setEdges((eds) =>
        addEdge(
          {
            ...connection,
            id: `edge:${connection.source}:${sourcePort}->${connection.target}:${targetPort}`,
            type: 'elsaConnection',
            data: {
              sourcePort,
              targetPort,
              readOnly: draft.isReadonly,
              onDeleteEdge: handleDeleteEdge,
            },
          },
          eds,
        ),
      );
    },
    [draft.isReadonly, draft.activities, draft.connections, descriptorsMap, handleDeleteEdge, setEdges],
  );

  const addActivityToCanvas = useCallback(
    (
      descriptor: ActivityDescriptor,
      position: { x: number; y: number },
      targetContainer?: { containerActivityId: string; slotKey?: string; localPosition: { x: number; y: number } } | null,
    ) => {
      if (draft.isReadonly) return;
      const rootFcNodeId = draft.rootNodeId || `${draft.definitionId}:${draft.rootId || 'flowchart'}`;
      let createdId: string | null = null;
      setDraft((prev) => {
        const res = addActivityToTree(
          prev.activities,
          descriptor,
          targetContainer ? targetContainer.localPosition : position,
          rootFcNodeId,
          targetContainer?.containerActivityId,
          targetContainer?.slotKey,
          descriptorsMap,
        );
        createdId = res.created.id;
        return {
          ...prev,
          activities: res.activities,
        };
      });
      if (createdId) {
        setSelectedNodeId(createdId);
        setInspectorTab('activity');
      }
    },
    [draft.isReadonly, draft.rootNodeId, draft.definitionId, draft.rootId, descriptorsMap],
  );

  const handleAddFromPalette = useCallback(
    (descriptor: ActivityDescriptor) => {
      const selectedNode = selectedNodeId ? nodes.find((n) => n.id === selectedNodeId) : null;
      const selectedGroupTarget =
        selectedNode && selectedNode.type === 'labeledGroup'
          ? {
              containerActivityId:
                (selectedNode.data as ElsaGroupNodeData).ownerActivityId ?? selectedNode.id,
              slotKey: (selectedNode.data as ElsaGroupNodeData).slotKey,
              localPosition: { x: 24, y: 64 },
            }
          : null;

      const offset = flattenActivities(draft.activities, descriptorsMap).length * 32;
      const center = reactFlow.screenToFlowPosition({
        x: window.innerWidth * 0.45 + (offset % 120),
        y: window.innerHeight * 0.4 + (offset % 120),
      });
      addActivityToCanvas(descriptor, center, selectedGroupTarget);
      setMobilePaletteOpen(false);
    },
    [addActivityToCanvas, draft.activities, descriptorsMap, nodes, reactFlow, selectedNodeId],
  );

  const handleDropOnCanvas = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const typeName = event.dataTransfer.getData(ACTIVITY_DRAG_MIME);
      if (!typeName) return;
      const descriptor = descriptorsMap.get(typeName);
      if (!descriptor) return;
      const flowPos = reactFlow.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      const containerTarget = findDeepestGroupAtPosition(flowPos, nodes);
      addActivityToCanvas(descriptor, flowPos, containerTarget);
    },
    [addActivityToCanvas, descriptorsMap, nodes, reactFlow],
  );

  const handleAutoLayout = useCallback(() => {
    setDraft((prev) => ({
      ...prev,
      activities: computeNestedAutoLayout(prev.activities, prev.connections, descriptorsMap),
    }));
    setFitViewTick((t) => t + 1);
  }, [descriptorsMap]);

  const updateSelectedActivity = useCallback(
    (nextActivity: ElsaFlowchartActivity) => {
      setDraft((prev) => ({
        ...prev,
        activities: updateActivityInTree(prev.activities, nextActivity, descriptorsMap),
      }));
    },
    [descriptorsMap],
  );

  // Keyboard shortcut Ctrl/Cmd+D to clone selected activity
  useHotkeys(
    'mod+d',
    (event) => {
      if (!selectedNodeId || draft.isReadonly) return;
      event.preventDefault();
      handleCloneNode(selectedNodeId);
    },
    { preventDefault: true, enableOnFormTags: false },
    [selectedNodeId, draft.isReadonly, handleCloneNode],
  );

  const switchVersion = useCallback(
    (targetVersion: number) => {
      const nextVersionParam =
        targetVersion === latestVersionNum ? undefined : `v${targetVersion}`;
      void navigate({
        to: '/workflows/defindation/$workflowId/edit',
        params: { workflowId },
        search: (prev) => ({
          ...prev,
          version: nextVersionParam,
        }),
        replace: true,
      });
    },
    [latestVersionNum, navigate, workflowId],
  );

  // Save / Publish / Retract / Revert / Delete Version Mutations
  const saveLabelsMut = useMutation(updateDefinitionLabelsMutationOptions());
  const saveMut = useMutation({
    ...saveWorkflowDefinitionMutationOptions(),
    onSuccess: async (savedModel, variables) => {
      autoDraft.clearDraft();
      const savedDefId = savedModel?.definitionId || draft.definitionId;
      const savedVersionId = savedModel?.id;

      if (savedVersionId && draft.labelIds.length > 0) {
        try {
          await saveLabelsMut.mutateAsync({ id: savedVersionId, labelIds: draft.labelIds });
        } catch {
          // Non-fatal if label update fails
        }
      }

      if (savedModel) {
        const nextBaseline = modelToDraftState(savedModel, draft.labelIds);
        setBaselineDraft(nextBaseline);
        setDraft(nextBaseline);
      }

      void invalidate('/api/v1/elsa/workflow-definitions');
      toast.success(variables.publish ? 'Workflow published' : 'Workflow draft saved', {
        description: `${savedModel?.name ?? draft.name} (v${savedModel?.version ?? draft.version})`,
      });

      if (isNew && savedDefId) {
        void navigate({
          to: '/workflows/defindation/$workflowId/edit',
          params: { workflowId: savedDefId },
          replace: true,
        });
      } else if (isViewingOldVersion) {
        void navigate({
          to: '/workflows/defindation/$workflowId/edit',
          params: { workflowId: savedDefId },
          search: (prev) => ({ ...prev, version: undefined }),
          replace: true,
        });
      }
    },
    onError: (err) => toast.error('Save failed', { description: err.message }),
  });

  const retractMut = useMutation({
    ...retractWorkflowDefinitionMutationOptions(),
    onSuccess: (updated) => {
      if (updated) {
        const nextState = modelToDraftState(updated, draft.labelIds);
        setBaselineDraft(nextState);
        setDraft(nextState);
      }
      void invalidate('/api/v1/elsa/workflow-definitions');
      toast.success('Workflow retracted to draft');
    },
    onError: (err) => toast.error('Retract failed', { description: err.message }),
  });

  const revertMut = useMutation({
    ...revertWorkflowVersionMutationOptions(),
    onSuccess: (updated) => {
      autoDraft.clearDraft();
      if (updated) {
        const nextState = modelToDraftState(updated, draft.labelIds);
        setBaselineDraft(nextState);
        setDraft(nextState);
        setFitViewTick((t) => t + 1);
      }
      void invalidate('/api/v1/elsa/workflow-definitions');
      if (isViewingOldVersion) {
        void navigate({
          to: '/workflows/defindation/$workflowId/edit',
          params: { workflowId },
          search: (prev) => ({ ...prev, version: undefined }),
          replace: true,
        });
      }
      toast.success('Reverted to selected version');
    },
    onError: (err) => toast.error('Revert failed', { description: err.message }),
  });

  const deleteVersionMut = useMutation({
    ...deleteWorkflowVersionMutationOptions(),
    onSuccess: (_data, vars) => {
      setDeleteVersionTarget(null);
      void invalidate('/api/v1/elsa/workflow-definitions');
      if (requestedVersionNum === vars.version) {
        switchVersion(latestVersionNum);
      }
      toast.success(`Deleted version v${vars.version}`);
    },
    onError: (err) => toast.error('Delete version failed', { description: err.message }),
  });

  const handleSave = (publish: boolean) => {
    if (!draft.name.trim()) {
      toast.error('Workflow name is required');
      setInspectorTab('settings');
      return;
    }
    const targetVersionOverride = isViewingOldVersion
      ? { id: latestVersionId, version: latestVersionNum }
      : undefined;
    const payload = buildSaveWorkflowRequest(draft, nodes, edges, publish, targetVersionOverride);
    saveMut.mutate(payload);
  };

  const handleOpenJsonModal = () => {
    const req = buildSaveWorkflowRequest(draft, nodes, edges, draft.isPublished);
    setJsonEditorText(JSON.stringify(req.model, null, 2));
    setJsonError(null);
    setJsonModalOpen(true);
  };

  const handleApplyJson = () => {
    try {
      const parsed = JSON.parse(jsonEditorText) as LinkedWorkflowDefinitionModel;
      const nextDraft = modelToDraftState(parsed, draft.labelIds);
      setDraft(nextDraft);
      setFitViewTick((t) => t + 1);
      setJsonModalOpen(false);
      toast.success('Flowchart updated from JSON');
    } catch {
      setJsonError('Invalid JSON payload.');
    }
  };

  const handleExportJson = () => {
    const req = buildSaveWorkflowRequest(draft, nodes, edges, draft.isPublished);
    const blob = new Blob([JSON.stringify(req.model, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${(draft.name || draft.definitionId).replace(/\s+/g, '-').toLowerCase()}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleDiscardLocalDraft = () => {
    autoDraft.clearDraft();
    restoredDraftRef.current = false;
    setDraft(baselineDraft);
    setFitViewTick((t) => t + 1);
    toast.success('Reverted to saved definition');
  };

  const allActivities = useMemo(
    () => flattenActivities(draft.activities, descriptorsMap),
    [draft.activities, descriptorsMap],
  );

  const selectedActivity = useMemo(
    () => (selectedNodeId ? findActivityInTree(draft.activities, selectedNodeId, descriptorsMap) : null),
    [draft.activities, selectedNodeId, descriptorsMap],
  );

  const handleVariablesChange = useCallback(
    (nextVariables: WorkflowStudioDraftState['variables']) => {
      setDraft((prev) => ({
        ...prev,
        variables: nextVariables,
        activities: syncActivitiesVariableRefs(prev.activities, nextVariables, descriptorsMap),
      }));
    },
    [descriptorsMap],
  );

  if (!isNew && (isLoadingActiveDefinition || (!isHydrated && !activeDefinitionError))) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-[620px] w-full rounded-xl" />
      </div>
    );
  }

  if (!isNew && activeDefinitionError && !activeDefinition) {
    return (
      <div className="flex h-full min-h-[480px] flex-col items-center justify-center gap-3 p-6 text-center">
        <div className="grid size-11 place-items-center rounded-full bg-destructive/10 text-destructive">
          <AlertTriangle className="size-5" />
        </div>
        <div className="space-y-1">
          <h2 className="text-sm font-semibold text-foreground">Unable to load workflow definition</h2>
          <p className="max-w-md text-xs text-muted-foreground">
            {activeDefinitionError instanceof Error
              ? activeDefinitionError.message
              : `Definition "${workflowId}" could not be retrieved from Elsa.`}
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={() =>
              void navigate({
                to: '/$moduleId/$menuId',
                params: { moduleId: 'workflows', menuId: 'definitions' },
              })
            }
          >
            <ArrowLeft className="size-3.5" />
            Definitions
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              void latestDefinitionQuery.refetch();
              void selectedVersionByIdQuery.refetch();
              void selectedVersionFallbackQuery.refetch();
            }}
          >
            <RefreshCw className="size-3.5" />
            Retry
          </Button>
          <Button size="sm" onClick={handleOpenJsonModal}>
            <Code2 className="size-3.5" />
            Import / View JSON
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col overflow-hidden bg-background">
      {/* Top Studio Header Bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
        <div className="flex min-w-0 items-center gap-2">
          <Button
            size="sm"
            variant="ghost"
            onClick={() =>
              void navigate({
                to: '/$moduleId/$menuId',
                params: { moduleId: 'workflows', menuId: 'definitions' },
              })
            }
          >
            <ArrowLeft className="size-3.5" />
            <span className="hidden sm:inline">Definitions</span>
          </Button>

          <div className="h-5 w-px bg-border" />

          <Input
            value={draft.name}
            disabled={draft.isReadonly}
            onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
            className="h-8 w-40 border-transparent bg-transparent px-2 text-sm font-semibold hover:border-border focus:border-ring sm:w-60"
          />

          {/* Version Switcher */}
          {!isNew && sortedVersions.length > 0 ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  variant={isViewingOldVersion ? 'secondary' : 'outline'}
                  className="h-7 gap-1 px-2 font-mono text-[11px] tabular"
                >
                  <History className="size-3 text-primary" />
                  v{draft.version}
                  {isViewingOldVersion ? ' (Old)' : ''}
                  <ChevronDown className="size-3 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-64">
                <DropdownMenuLabel className="text-[11px]">
                  Workflow Versions ({sortedVersions.length})
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {sortedVersions.map((ver) => {
                  const verNum = Number(ver.version ?? 1);
                  const isCurrent = verNum === draft.version;
                  return (
                    <DropdownMenuItem
                      key={ver.id ?? verNum}
                      onClick={() => switchVersion(verNum)}
                      className="flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-xs font-semibold tabular">v{verNum}</span>
                          {ver.isLatest ? (
                            <Badge variant="info" className="px-1 py-0 text-[9px]">
                              Latest
                            </Badge>
                          ) : null}
                          {ver.isPublished ? (
                            <Badge variant="success" className="px-1 py-0 text-[9px]">
                              Published
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          {ver.createdAt ? formatDate(ver.createdAt, language) : '—'}
                        </p>
                      </div>
                      {isCurrent ? <Check className="size-3.5 text-primary" /> : null}
                    </DropdownMenuItem>
                  );
                })}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Badge variant="outline" className="font-mono text-[10px] tabular">
              v{draft.version}
            </Badge>
          )}

          <Badge variant={draft.isPublished ? 'success' : 'warning'} className="text-[10px]">
            {draft.isPublished ? 'Published' : 'Draft'}
          </Badge>

          {autoDraft.status === 'saved' || autoDraft.status === 'restored' ? (
            <div className="hidden items-center gap-1.5 md:inline-flex">
              <span className="inline-flex items-center gap-1 text-[10px] text-success">
                <CheckCircle2 className="size-3" />
                Draft saved
              </span>
              {autoDraft.status === 'restored' && !isNew ? (
                <button
                  type="button"
                  onClick={handleDiscardLocalDraft}
                  className="text-[10px] text-muted-foreground underline hover:text-foreground"
                >
                  Reset
                </button>
              ) : null}
            </div>
          ) : autoDraft.isDirty ? (
            <span className="hidden text-[10px] text-muted-foreground md:inline">
              Unsaved edits
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {/* Mobile Palette / Inspector triggers */}
          <Button
            size="sm"
            variant="outline"
            className="lg:hidden"
            onClick={() => setMobilePaletteOpen(true)}
          >
            <PanelLeft className="size-3.5" />
            Activities
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="lg:hidden"
            onClick={() => setMobileInspectorOpen(true)}
          >
            <PanelRight className="size-3.5" />
            Inspector
          </Button>

          <Button size="sm" variant="outline" onClick={handleAutoLayout} title="Auto-layout graph">
            <LayoutGrid className="size-3.5" />
            <span className="hidden sm:inline">Auto-Layout</span>
          </Button>

          <Button size="sm" variant="outline" onClick={handleOpenJsonModal} title="View / Edit JSON">
            <Code2 className="size-3.5" />
            <span className="hidden md:inline">JSON</span>
          </Button>

          <Button size="sm" variant="outline" onClick={handleExportJson} title="Export JSON">
            <Download className="size-3.5" />
          </Button>

          {!isNew ? (
            <Can I="execute" a="Workflow">
              <Button size="sm" variant="outline" onClick={() => setExecuteOpen(true)}>
                <Play className="size-3.5 text-success" />
                <span className="hidden sm:inline">Run</span>
              </Button>
            </Can>
          ) : null}

          <Can I="update" a="Workflow">
            {draft.isPublished && !isNew && !isViewingOldVersion ? (
              <Button
                size="sm"
                variant="outline"
                disabled={retractMut.isPending}
                onClick={() => retractMut.mutate(draft.definitionId)}
              >
                <Undo2 className="size-3.5" />
                Retract
              </Button>
            ) : null}

            <Button
              size="sm"
              variant="outline"
              disabled={saveMut.isPending || draft.isReadonly}
              onClick={() => handleSave(false)}
            >
              <Save className="size-3.5" />
              {isViewingOldVersion ? 'Save as Newest' : 'Save Draft'}
            </Button>

            <Button
              size="sm"
              disabled={saveMut.isPending || draft.isReadonly}
              onClick={() => handleSave(true)}
            >
              <Rocket className="size-3.5" />
              {isViewingOldVersion ? 'Publish as Newest' : 'Publish'}
            </Button>
          </Can>
        </div>
      </header>

      {/* Historical Version Banner */}
      {isViewingOldVersion ? (
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-warning/35 bg-warning/10 px-3 py-1.5 text-xs">
          <div className="flex items-center gap-2 text-foreground">
            <History className="size-3.5 shrink-0 text-warning" />
            <span>
              Viewing historical version <strong className="font-mono">v{draft.version}</strong>{' '}
              (latest is <strong className="font-mono">v{latestVersionNum}</strong>). Saving or
              publishing edits will write to the newest version.
            </span>
          </div>
          <div className="flex items-center gap-1.5">
            <Can I="update" a="Workflow">
              <Button
                size="sm"
                variant="outline"
                className="h-7 px-2.5 text-[11px]"
                disabled={revertMut.isPending}
                onClick={() =>
                  revertMut.mutate({ definitionId: draft.definitionId, version: draft.version })
                }
              >
                <RotateCcw className="size-3" />
                Revert Latest to v{draft.version}
              </Button>
            </Can>
            <Button
              size="sm"
              variant="secondary"
              className="h-7 px-2.5 text-[11px]"
              onClick={() => switchVersion(latestVersionNum)}
            >
              Back to Latest (v{latestVersionNum})
            </Button>
          </div>
        </div>
      ) : null}

      {/* 3-Pane Studio Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden lg:grid-cols-[280px_1fr_340px]">
        {/* Left: Activity Palette (Desktop) */}
        <ActivityPalette
          descriptors={descriptors}
          isLoading={descriptorsQuery.isLoading}
          onAddActivity={handleAddFromPalette}
          className="hidden lg:flex"
        />

        {/* Center: React Flow Canvas */}
        <div
          className="relative h-full min-h-0 w-full overflow-hidden"
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={handleDropOnCanvas}
        >
          <ReactFlow<ElsaStudioNode, Edge<ElsaFlowEdgeData>>
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeDragStop={(_e, _n, allNodes) => syncPositionsToDraft(allNodes)}
            onConnect={handleConnect}
            onNodeClick={(_event, node) => {
              const gData = node.type === 'labeledGroup' ? (node.data as ElsaGroupNodeData) : null;
              const targetId = gData?.isSlot && gData.ownerActivityId ? gData.ownerActivityId : node.id;
              setSelectedNodeId(targetId);
              setInspectorTab('activity');
            }}
            onPaneClick={() => setSelectedNodeId(null)}
            elevateNodesOnSelect={false}
            minZoom={0.15}
            maxZoom={2}
            fitView
            fitViewOptions={{ padding: 0.14 }}
            deleteKeyCode={draft.isReadonly ? null : ['Backspace', 'Delete']}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={18} size={1} />
            <Controls className="!bottom-16 lg:!bottom-0" />
            <MiniMap pannable zoomable className="!bottom-16 lg:!bottom-0" />
          </ReactFlow>

          <div className="pointer-events-none absolute bottom-3 left-14 hidden rounded-lg border border-border/70 bg-card/85 px-2.5 py-1 text-[10px] text-muted-foreground backdrop-blur sm:block">
            Drag activities onto canvas or inside containers · Ctrl+D clones selected ·{' '}
            {allActivities.length} nodes · {edges.length} edges
          </div>
        </div>

        {/* Right: 3-Tab Studio Inspector (Desktop) */}
        <aside className="hidden h-full min-h-0 flex-col overflow-hidden border-l border-border bg-card lg:flex">
          <Tabs
            value={inspectorTab}
            onValueChange={(v) => setInspectorTab(v as typeof inspectorTab)}
            className="flex h-full min-h-0 flex-col overflow-hidden"
          >
            <div className="shrink-0 border-b border-border/70 px-3 pt-2.5 pb-2">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="activity" className="text-[11px]">
                  Activity
                </TabsTrigger>
                <TabsTrigger value="variables" className="text-[11px]">
                  Variables ({draft.variables.length})
                </TabsTrigger>
                <TabsTrigger value="settings" className="text-[11px]">
                  Settings
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent
              value="activity"
              className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
            >
              {selectedActivity ? (
                <ActivityPropertyForm
                  activity={selectedActivity}
                  descriptor={descriptorsMap.get(selectedActivity.type)}
                  variables={draft.variables}
                  expressionDescriptors={expressionDescriptorsQuery.data?.items ?? []}
                  commitStrategies={actCommitStrategiesQuery.data?.items ?? []}
                  logPersistenceStrategies={logPersistenceQuery.data?.items ?? []}
                  readOnly={draft.isReadonly}
                  onChange={updateSelectedActivity}
                  onClone={() => handleCloneNode(selectedActivity.id)}
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                  <p className="text-xs font-medium text-foreground">No activity selected</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Click any node or container on the canvas to configure its properties,
                    expression syntax, and variable bindings.
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent
              value="variables"
              className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
            >
              <WorkflowVariablesPanel
                variables={draft.variables}
                activities={draft.activities}
                variableTypes={variableTypesQuery.data?.items ?? []}
                storageDrivers={storageDriversQuery.data?.items ?? []}
                readOnly={draft.isReadonly}
                onChange={handleVariablesChange}
              />
            </TabsContent>

            <TabsContent
              value="settings"
              className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
            >
              <WorkflowSettingsPanel
                draft={draft}
                activationStrategies={activationStrategiesQuery.data?.items ?? []}
                incidentStrategies={incidentStrategiesQuery.data?.items ?? []}
                commitStrategies={wfCommitStrategiesQuery.data?.items ?? []}
                allLabels={labelsListQuery.data?.items ?? []}
                versions={sortedVersions}
                readOnly={draft.isReadonly}
                onUpdateDraft={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
                onSelectVersion={switchVersion}
                onRevertVersion={(version) =>
                  revertMut.mutate({ definitionId: draft.definitionId, version })
                }
                onDeleteVersion={(version) => setDeleteVersionTarget(version)}
                isReverting={revertMut.isPending}
                isDeletingVersion={deleteVersionMut.isPending}
              />
            </TabsContent>
          </Tabs>
        </aside>
      </div>

      {/* Mobile Palette Sheet */}
      <Sheet open={mobilePaletteOpen} onOpenChange={setMobilePaletteOpen}>
        <SheetContent side="left" className="flex h-full w-[88vw] max-w-sm flex-col overflow-hidden p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Activity Palette</SheetTitle>
          </SheetHeader>
          <ActivityPalette
            descriptors={descriptors}
            isLoading={descriptorsQuery.isLoading}
            onAddActivity={handleAddFromPalette}
            className="min-h-0 flex-1 border-r-0"
          />
        </SheetContent>
      </Sheet>

      {/* Mobile Inspector Sheet */}
      <Sheet open={mobileInspectorOpen} onOpenChange={setMobileInspectorOpen}>
        <SheetContent side="right" className="flex h-full w-[92vw] max-w-md flex-col overflow-hidden p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Studio Inspector</SheetTitle>
          </SheetHeader>
          <Tabs
            value={inspectorTab}
            onValueChange={(v) => setInspectorTab(v as typeof inspectorTab)}
            className="flex h-full min-h-0 flex-1 flex-col overflow-hidden pt-4"
          >
            <div className="shrink-0 border-b border-border/70 px-3 pb-2">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="activity" className="text-[11px]">
                  Activity
                </TabsTrigger>
                <TabsTrigger value="variables" className="text-[11px]">
                  Variables ({draft.variables.length})
                </TabsTrigger>
                <TabsTrigger value="settings" className="text-[11px]">
                  Settings
                </TabsTrigger>
              </TabsList>
            </div>
            <TabsContent
              value="activity"
              className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
            >
              {selectedActivity ? (
                <ActivityPropertyForm
                  activity={selectedActivity}
                  descriptor={descriptorsMap.get(selectedActivity.type)}
                  variables={draft.variables}
                  expressionDescriptors={expressionDescriptorsQuery.data?.items ?? []}
                  commitStrategies={actCommitStrategiesQuery.data?.items ?? []}
                  logPersistenceStrategies={logPersistenceQuery.data?.items ?? []}
                  readOnly={draft.isReadonly}
                  onChange={updateSelectedActivity}
                  onClone={() => handleCloneNode(selectedActivity.id)}
                />
              ) : (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Select a node on the canvas to configure it.
                </div>
              )}
            </TabsContent>
            <TabsContent
              value="variables"
              className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
            >
              <WorkflowVariablesPanel
                variables={draft.variables}
                activities={draft.activities}
                variableTypes={variableTypesQuery.data?.items ?? []}
                storageDrivers={storageDriversQuery.data?.items ?? []}
                readOnly={draft.isReadonly}
                onChange={handleVariablesChange}
              />
            </TabsContent>
            <TabsContent
              value="settings"
              className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
            >
              <WorkflowSettingsPanel
                draft={draft}
                activationStrategies={activationStrategiesQuery.data?.items ?? []}
                incidentStrategies={incidentStrategiesQuery.data?.items ?? []}
                commitStrategies={wfCommitStrategiesQuery.data?.items ?? []}
                allLabels={labelsListQuery.data?.items ?? []}
                versions={sortedVersions}
                readOnly={draft.isReadonly}
                onUpdateDraft={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
                onSelectVersion={switchVersion}
                onRevertVersion={(version) =>
                  revertMut.mutate({ definitionId: draft.definitionId, version })
                }
                onDeleteVersion={(version) => setDeleteVersionTarget(version)}
                isReverting={revertMut.isPending}
                isDeletingVersion={deleteVersionMut.isPending}
              />
            </TabsContent>
          </Tabs>
        </SheetContent>
      </Sheet>

      {/* JSON Schema Modal */}
      <Dialog open={jsonModalOpen} onOpenChange={setJsonModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Elsa v3 Workflow Definition JSON</DialogTitle>
            <DialogDescription>
              Inspect or paste an Elsa Flowchart model (supports nested FlowNode / Loop containers).
            </DialogDescription>
          </DialogHeader>
          <Textarea
            rows={16}
            value={jsonEditorText}
            onChange={(e) => setJsonEditorText(e.target.value)}
            className="font-mono text-xs"
          />
          {jsonError ? <p className="text-xs text-destructive">{jsonError}</p> : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setJsonModalOpen(false)}>
              Close
            </Button>
            {!draft.isReadonly ? (
              <Button onClick={handleApplyJson}>
                <Upload className="size-3.5" />
                Apply JSON to Canvas
              </Button>
            ) : null}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Execute / Dispatch Dialog */}
      <WorkflowExecuteDialog
        open={executeOpen}
        onOpenChange={setExecuteOpen}
        definitionId={draft.definitionId}
        workflowName={draft.name}
      />

      {/* Delete Version Confirmation */}
      <WorkflowConfirmDialog
        open={deleteVersionTarget !== null}
        onOpenChange={(open) => {
          if (!open) setDeleteVersionTarget(null);
        }}
        title="Delete Workflow Version"
        description={`Delete version v${deleteVersionTarget ?? ''} of "${draft.name}"? This cannot be undone.`}
        confirmLabel="Delete Version"
        destructive
        isPending={deleteVersionMut.isPending}
        onConfirm={() => {
          if (deleteVersionTarget !== null) {
            deleteVersionMut.mutate({
              definitionId: draft.definitionId,
              version: deleteVersionTarget,
            });
          }
        }}
      />
    </div>
  );
}

export default function WorkflowEditorPage({ routeParams, search }: WorkspacePageProps) {
  const workflowId = routeParams?.workflowId || 'new';

  useEffect(() => {
    useNavigationMemoryStore.getState().enterStudioSidebarCollapse();
    return () => {
      useNavigationMemoryStore.getState().restoreStudioSidebarCollapse();
    };
  }, []);

  return (
    <ReactFlowProvider>
      <WorkflowStudioCanvasInner workflowId={workflowId} requestedVersion={search.version} />
    </ReactFlowProvider>
  );
}
