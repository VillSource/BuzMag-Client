import { useCallback, useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { useBlocker, useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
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
  CloudUpload,
  Code2,
  Download,
  FileEdit,
  GitBranch,
  HardDrive,
  History,
  LayoutGrid,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRight,
  PanelRightClose,
  PanelRightOpen,
  Play,
  RefreshCw,
  Rocket,
  RotateCcw,
  Save,
  Trash2,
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
import { useWorkflowsStore } from '@/modules/workflows/stores/use-workflows-store';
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
import {
  deleteWorkflowLocalDraft,
  getWorkflowLocalDraft,
  listWorkflowLocalDrafts,
  makeWorkflowDraftKey,
  saveWorkflowLocalDraft,
  workflowLocalDraftsQueryKey,
  type WorkflowLocalDraftRecord,
} from '@/modules/workflows/utils/workflow-local-drafts';

const NODE_TYPES = {
  elsaActivity: ElsaActivityNode,
  labeledGroup: LabeledGroupNode,
};
const EDGE_TYPES = { elsaConnection: ElsaConnectionEdge };
const EMPTY_DESCRIPTORS: ActivityDescriptor[] = [];
const EMPTY_LOCAL_DRAFTS: WorkflowLocalDraftRecord[] = [];

interface ServerVersionConflict {
  localRecord: WorkflowLocalDraftRecord;
  serverModel: LinkedWorkflowDefinitionModel;
  serverDraft: WorkflowStudioDraftState;
}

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
  const queryClient = useQueryClient();
  const scope = useWorkflowScope();
  const invalidate = useWorkflowInvalidate();
  const language = useShellConfigStore((state) => state.language);
  const reactFlow = useReactFlow<ElsaStudioNode, Edge<ElsaFlowEdgeData>>();
  const nodesInitialized = useNodesInitialized();
  const isNew = workflowId === 'new';

  // Persistent Desktop Studio Side Panel State
  const studioLeftPanelOpen = useWorkflowsStore((state) => state.studioLeftPanelOpen);
  const studioRightPanelOpen = useWorkflowsStore((state) => state.studioRightPanelOpen);
  const toggleStudioLeftPanel = useWorkflowsStore((state) => state.toggleStudioLeftPanel);
  const toggleStudioRightPanel = useWorkflowsStore((state) => state.toggleStudioRightPanel);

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

  // Local draft + conflict resolution state
  const [isHydrated, setIsHydrated] = useState(false);
  const [fitViewTick, setFitViewTick] = useState(0);
  const [localDraftStatus, setLocalDraftStatus] = useState<'idle' | 'saving' | 'saved' | 'restored'>(
    'idle',
  );
  const [serverConflict, setServerConflict] = useState<ServerVersionConflict | null>(null);

  const selectedNodeIdRef = useRef<string | null>(null);
  selectedNodeIdRef.current = selectedNodeId;
  const liveStateRef = useRef({
    draft,
    baselineDraft,
    isDirty: false,
    descriptorsMap: new Map<string, ActivityDescriptor>(),
  });
  const lastFittedTickRef = useRef(0);
  const hydratedContextKeyRef = useRef<string | null>(null);
  const hydratedServerIdRef = useRef<string | null>(null);
  const hydratedLabelsKeyRef = useRef<string | null>(null);
  const acknowledgedServerIdRef = useRef<string | null>(null);
  const skipBlockerRef = useRef(false);
  const leavingViaBlockerRef = useRef(false);
  const justSavedRef = useRef(false);

  const parsedReqVer = requestedVersion
    ? Number(String(requestedVersion).replace(/^"|"$/g, '').replace(/^v/i, ''))
    : NaN;
  const requestedVersionNum =
    Number.isFinite(parsedReqVer) && parsedReqVer > 0 ? parsedReqVer : null;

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

  // List of all local drafts in IndexedDB for current tenant+user
  const localDraftsQuery = useQuery({
    queryKey: workflowLocalDraftsQueryKey(scope),
    queryFn: () => listWorkflowLocalDrafts(scope),
    staleTime: 10_000,
  });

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

  const descriptors = descriptorsQuery.data?.items ?? EMPTY_DESCRIPTORS;
  const descriptorsMap = useMemo(() => {
    const map = new Map<string, ActivityDescriptor>();
    for (const d of descriptors) {
      if (d.typeName) map.set(d.typeName, d);
    }
    return map;
  }, [descriptors]);

  const draftKey = makeWorkflowDraftKey(workflowId, isViewingOldVersion ? requestedVersionNum : null);

  // IndexedDB lookup for the active workflow + scope
  const localDraftLookupQuery = useQuery({
    queryKey: [
      'workflows',
      'local-draft-entry',
      scope.tenantId ?? 'none',
      scope.effectiveUserId,
      draftKey,
    ] as const,
    queryFn: () => getWorkflowLocalDraft(scope, draftKey),
    staleTime: 0,
    gcTime: 0,
  });

  const isDirty = useMemo(
    () => isHydrated && JSON.stringify(draft) !== JSON.stringify(baselineDraft),
    [isHydrated, draft, baselineDraft],
  );
  liveStateRef.current = {
    draft,
    baselineDraft,
    isDirty,
    descriptorsMap,
  };

  // Reset hydration & selection state cleanly when switching workflow or version
  useEffect(() => {
    hydratedContextKeyRef.current = null;
    hydratedServerIdRef.current = null;
    hydratedLabelsKeyRef.current = null;
    acknowledgedServerIdRef.current = null;
    lastFittedTickRef.current = 0;
    skipBlockerRef.current = false;
    leavingViaBlockerRef.current = false;
    setSelectedNodeId(null);
    setCollapsedGroupIds(new Set());
    setServerConflict(null);
    setLocalDraftStatus('idle');
    setIsHydrated(false);
  }, [workflowId, requestedVersionNum, scope.tenantId, scope.effectiveUserId]);

  // Hydrate Studio from IndexedDB local draft or server definition (+ detect newer server version)
  useEffect(() => {
    if (localDraftLookupQuery.isLoading) return;
    if (!isNew && !activeDefinition) return;

    const contextKey = isNew
      ? `${scope.tenantId ?? 'none'}:${scope.effectiveUserId}:new`
      : `${scope.tenantId ?? 'none'}:${scope.effectiveUserId}:${workflowId}:v${activeDefinition?.version ?? 1}:${activeDefinition?.id ?? 'id'}`;

    const existingLocal = localDraftLookupQuery.data ?? null;

    if (isNew) {
      if (hydratedContextKeyRef.current === contextKey) return;
      hydratedContextKeyRef.current = contextKey;
      setBaselineDraft(initialStub);
      if (existingLocal) {
        setDraft(existingLocal.draft);
        setLocalDraftStatus('restored');
        toast.info('Local draft restored', {
          description: `Resumed unsaved new workflow "${existingLocal.name}".`,
        });
      } else {
        setDraft(initialStub);
        setLocalDraftStatus('idle');
      }
      setIsHydrated(true);
      setFitViewTick((t) => t + 1);
      return;
    }

    if (!activeDefinition) return;
    const labelIds = (defLabelsQuery.data ?? []).map((l) => l.id);
    const rawServerDraft = modelToDraftState(activeDefinition, labelIds);
    const effectiveReadonly = Boolean(
      activeDefinition.isSystem ||
        (latestDefinitionQuery.data?.isReadonly ?? (!isViewingOldVersion && rawServerDraft.isReadonly)),
    );
    const serverDraft: WorkflowStudioDraftState = {
      ...rawServerDraft,
      isReadonly: effectiveReadonly,
    };
    const serverId = activeDefinition.id ?? '';
    const serverVersionNum = Number(activeDefinition.version ?? 1);

    // Case 1: Initial hydration for this workflow/version
    if (hydratedContextKeyRef.current === null) {
      hydratedContextKeyRef.current = contextKey;
      hydratedServerIdRef.current = serverId;
      setBaselineDraft(serverDraft);

      if (existingLocal) {
        const isServerNewerThanLocal =
          !isViewingOldVersion &&
          (serverVersionNum > existingLocal.baseVersion ||
            (Boolean(existingLocal.baseVersionId) &&
              Boolean(serverId) &&
              serverId !== existingLocal.baseVersionId)) &&
          existingLocal.acknowledgedServerVersionId !== serverId;

        if (isServerNewerThanLocal) {
          // Render server workflow visibly behind the conflict dialog until user chooses
          setDraft(serverDraft);
          setIsHydrated(true);
          setFitViewTick((t) => t + 1);
          setServerConflict({
            localRecord: existingLocal,
            serverModel: activeDefinition,
            serverDraft,
          });
          return;
        }

        acknowledgedServerIdRef.current = existingLocal.acknowledgedServerVersionId ?? null;
        setDraft(existingLocal.draft);
        setLocalDraftStatus('restored');
        setIsHydrated(true);
        setFitViewTick((t) => t + 1);
        toast.info('Local draft restored', {
          description: `Resumed local edits for "${existingLocal.name}".`,
        });
        return;
      }

      setDraft(serverDraft);
      setLocalDraftStatus('idle');
      setIsHydrated(true);
      setFitViewTick((t) => t + 1);
      return;
    }

    // Case 2: Background refetch brought a brand-new server version while Studio is open
    if (
      hydratedServerIdRef.current &&
      serverId &&
      serverId !== hydratedServerIdRef.current &&
      !isViewingOldVersion
    ) {
      if (justSavedRef.current) {
        justSavedRef.current = false;
        hydratedServerIdRef.current = serverId;
        hydratedContextKeyRef.current = contextKey;
        setBaselineDraft(serverDraft);
        return;
      }

      hydratedServerIdRef.current = serverId;
      hydratedContextKeyRef.current = contextKey;

      const live = liveStateRef.current;
      if (live.isDirty && acknowledgedServerIdRef.current !== serverId) {
        setServerConflict({
          localRecord: {
            draftKey,
            workflowKey: workflowId,
            definitionId: live.draft.definitionId,
            name: live.draft.name,
            baseVersion: live.baselineDraft.version,
            baseVersionId: live.baselineDraft.id,
            baseUpdatedAt: null,
            savedAt: new Date().toISOString(),
            nodeCount: flattenActivities(live.draft.activities, live.descriptorsMap).length,
            draft: live.draft,
          },
          serverModel: activeDefinition,
          serverDraft,
        });
      } else if (!live.isDirty) {
        setBaselineDraft(serverDraft);
        setDraft(serverDraft);
        setFitViewTick((t) => t + 1);
      }
    }
  }, [
    localDraftLookupQuery.isLoading,
    localDraftLookupQuery.data,
    isNew,
    activeDefinition,
    defLabelsQuery.data,
    scope.tenantId,
    scope.effectiveUserId,
    workflowId,
    initialStub,
    isViewingOldVersion,
    latestDefinitionQuery.data?.isReadonly,
    draftKey,
  ]);

  // Sync labels once defLabelsQuery resolves after initial definition hydration
  useEffect(() => {
    if (isNew || !defLabelsQuery.data || !defVersionId || !isHydrated) return;
    const labelsKey = `${defVersionId}:${defLabelsQuery.data.map((l) => l.id).join(',')}`;
    if (hydratedLabelsKeyRef.current === labelsKey) return;
    hydratedLabelsKeyRef.current = labelsKey;
    const labelIds = defLabelsQuery.data.map((l) => l.id);
    setBaselineDraft((prev) => ({ ...prev, labelIds }));
    if (localDraftStatus !== 'restored' && !isDirty) {
      setDraft((prev) => ({ ...prev, labelIds }));
    }
  }, [isNew, defLabelsQuery.data, defVersionId, isHydrated, localDraftStatus, isDirty]);

  const buildLocalDraftRecord = useCallback(
    (ackServerId?: string | null): WorkflowLocalDraftRecord => ({
      draftKey,
      workflowKey: isNew ? 'new' : workflowId,
      definitionId: draft.definitionId,
      name: draft.name.trim() || 'Untitled Workflow',
      baseVersion: isNew ? 1 : Number(activeDefinition?.version ?? baselineDraft.version ?? 1),
      baseVersionId: isNew ? '' : (activeDefinition?.id ?? baselineDraft.id ?? ''),
      baseUpdatedAt: activeDefinition?.createdAt ?? null,
      acknowledgedServerVersionId: ackServerId ?? acknowledgedServerIdRef.current ?? null,
      savedAt: new Date().toISOString(),
      nodeCount: flattenActivities(draft.activities, descriptorsMap).length,
      draft,
    }),
    [
      draftKey,
      isNew,
      workflowId,
      draft,
      activeDefinition?.version,
      activeDefinition?.id,
      activeDefinition?.createdAt,
      baselineDraft.version,
      baselineDraft.id,
      descriptorsMap,
    ],
  );

  const flushLocalDraftNow = useCallback(async () => {
    if (!isHydrated || !isDirty) return;
    const record = buildLocalDraftRecord();
    await saveWorkflowLocalDraft(scope, record);
    setLocalDraftStatus('saved');
    void queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
  }, [isHydrated, isDirty, buildLocalDraftRecord, scope, queryClient]);

  // Debounced temporary local auto-save whenever dirty
  const serializedDraft = useMemo(() => JSON.stringify(draft), [draft]);
  useEffect(() => {
    if (!isHydrated || !isDirty || serverConflict) return;
    setLocalDraftStatus('saving');
    const timer = window.setTimeout(() => {
      const record = buildLocalDraftRecord();
      void saveWorkflowLocalDraft(scope, record)
        .then(() => {
          setLocalDraftStatus('saved');
          void queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
        })
        .catch(() => {
          // Non-fatal IndexedDB failure
        });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [serializedDraft, isHydrated, isDirty, serverConflict, buildLocalDraftRecord, scope, queryClient]);

  // Block navigation when unsaved edits exist so user can choose Server vs Temporary Local Draft
  const blocker = useBlocker({
    shouldBlockFn: ({ current, next }) =>
      isDirty && !skipBlockerRef.current && current.fullPath !== next.fullPath,
    withResolver: true,
    enableBeforeUnload: false,
  });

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

  // Sync draft + descriptors -> React Flow nodes & edges (NEVER triggered by selectedNodeId!)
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

    const activeSelId = selectedNodeIdRef.current;
    setNodes(
      mappedNodes.map((n) => ({
        ...n,
        selected: activeSelId ? n.id === activeSelId : false,
      })),
    );
    setEdges(mappedEdges);
  }, [
    isHydrated,
    draft,
    descriptorsMap,
    collapsedGroupIds,
    handleToggleCollapseGroup,
    handleDeleteNode,
    handleCloneNode,
    handleDeleteEdge,
    handleResizeGroup,
    setNodes,
    setEdges,
  ]);

  // Lightweight selection sync without rebuilding nodes/edges or altering viewport zoom
  useEffect(() => {
    setNodes((prev) => {
      let changed = false;
      const next = prev.map((n) => {
        const nextSelected = selectedNodeId ? n.id === selectedNodeId : false;
        if (Boolean(n.selected) === nextSelected) return n;
        changed = true;
        return { ...n, selected: nextSelected };
      });
      return changed ? next : prev;
    });
  }, [selectedNodeId, setNodes]);

  // Strictly one-shot fitView per explicit fitViewTick increment
  useEffect(() => {
    if (!isHydrated || !nodesInitialized || nodes.length === 0) return;
    if (fitViewTick <= lastFittedTickRef.current) return;
    lastFittedTickRef.current = fitViewTick;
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

  const clearCurrentLocalDraft = useCallback(async () => {
    await deleteWorkflowLocalDraft(scope, draftKey);
    setLocalDraftStatus('idle');
    void queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
  }, [scope, draftKey, queryClient]);

  // Save / Publish / Retract / Revert / Delete Version Mutations
  const saveLabelsMut = useMutation(updateDefinitionLabelsMutationOptions());
  const saveMut = useMutation({
    ...saveWorkflowDefinitionMutationOptions(),
    onSuccess: async (savedModel, variables) => {
      justSavedRef.current = true;
      await clearCurrentLocalDraft();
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
        hydratedServerIdRef.current = savedModel.id ?? hydratedServerIdRef.current;
        acknowledgedServerIdRef.current = savedModel.id ?? null;
        setBaselineDraft(nextBaseline);
        setDraft(nextBaseline);
      }

      void invalidate('/api/v1/elsa/workflow-definitions');
      toast.success(variables.publish ? 'Workflow published' : 'Workflow draft saved to server', {
        description: `${savedModel?.name ?? draft.name} (v${savedModel?.version ?? draft.version})`,
      });

      if (leavingViaBlockerRef.current) {
        return;
      }

      if (isNew && savedDefId) {
        skipBlockerRef.current = true;
        void navigate({
          to: '/workflows/defindation/$workflowId/edit',
          params: { workflowId: savedDefId },
          replace: true,
        });
      } else if (isViewingOldVersion) {
        skipBlockerRef.current = true;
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
    onSuccess: async (updated) => {
      await clearCurrentLocalDraft();
      if (updated) {
        const nextState = modelToDraftState(updated, draft.labelIds);
        setBaselineDraft(nextState);
        setDraft(nextState);
        setFitViewTick((t) => t + 1);
      }
      void invalidate('/api/v1/elsa/workflow-definitions');
      if (isViewingOldVersion) {
        skipBlockerRef.current = true;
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

  const handleSaveLocalExplicit = async () => {
    await saveWorkflowLocalDraft(scope, buildLocalDraftRecord());
    setLocalDraftStatus('saved');
    void queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
    toast.success('Local draft saved', {
      description: `Saved "${draft.name || draft.definitionId}" to browser storage.`,
    });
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

  const handleDiscardLocalDraft = async () => {
    await clearCurrentLocalDraft();
    setDraft(baselineDraft);
    setFitViewTick((t) => t + 1);
    toast.success('Reset to saved definition');
  };

  // Conflict resolution handlers
  const handleKeepLocalConflictDraft = async () => {
    if (!serverConflict) return;
    const serverId = serverConflict.serverModel.id ?? '';
    acknowledgedServerIdRef.current = serverId || null;
    const updatedRecord: WorkflowLocalDraftRecord = {
      ...serverConflict.localRecord,
      acknowledgedServerVersionId: serverId || null,
    };
    await saveWorkflowLocalDraft(scope, updatedRecord);
    void queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
    setBaselineDraft(serverConflict.serverDraft);
    setDraft(serverConflict.localRecord.draft);
    setLocalDraftStatus('restored');
    setFitViewTick((t) => t + 1);
    setServerConflict(null);
    toast.info('Kept editing local draft', {
      description: `Saving later will write to newest version (v${serverConflict.serverDraft.version}).`,
    });
  };

  const handleLoadNewServerVersion = async () => {
    if (!serverConflict) return;
    await deleteWorkflowLocalDraft(scope, serverConflict.localRecord.draftKey);
    void queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
    setBaselineDraft(serverConflict.serverDraft);
    setDraft(serverConflict.serverDraft);
    setLocalDraftStatus('idle');
    setFitViewTick((t) => t + 1);
    setServerConflict(null);
    toast.success(`Loaded server version v${serverConflict.serverDraft.version}`);
  };

  // Unsaved Navigation Blocker handlers
  const handleBlockerKeepLocal = async () => {
    await flushLocalDraftNow();
    toast.info('Saved temporary local draft', {
      description: 'You can resume your edits anytime from Local Drafts.',
    });
    skipBlockerRef.current = true;
    blocker.proceed?.();
  };

  const handleBlockerSaveServer = async () => {
    if (!draft.name.trim()) {
      toast.error('Workflow name is required');
      blocker.reset?.();
      setInspectorTab('settings');
      return;
    }
    leavingViaBlockerRef.current = true;
    try {
      const targetVersionOverride = isViewingOldVersion
        ? { id: latestVersionId, version: latestVersionNum }
        : undefined;
      const payload = buildSaveWorkflowRequest(draft, nodes, edges, false, targetVersionOverride);
      await saveMut.mutateAsync(payload);
      skipBlockerRef.current = true;
      blocker.proceed?.();
    } catch {
      leavingViaBlockerRef.current = false;
    }
  };

  const handleBlockerDiscard = async () => {
    await clearCurrentLocalDraft();
    skipBlockerRef.current = true;
    blocker.proceed?.();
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

  const localDrafts = localDraftsQuery.data ?? EMPTY_LOCAL_DRAFTS;

  const gridColsClass =
    studioLeftPanelOpen && studioRightPanelOpen
      ? 'lg:grid-cols-[280px_1fr_340px]'
      : studioLeftPanelOpen
        ? 'lg:grid-cols-[280px_1fr]'
        : studioRightPanelOpen
          ? 'lg:grid-cols-[1fr_340px]'
          : 'lg:grid-cols-[1fr]';

  if (localDraftLookupQuery.isLoading || (!isNew && isLoadingActiveDefinition && !activeDefinition)) {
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
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 sm:gap-2">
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

          {/* Desktop Left Panel Toggle */}
          <Button
            size="icon-sm"
            variant={studioLeftPanelOpen ? 'secondary' : 'ghost'}
            className="hidden lg:inline-flex"
            aria-label={studioLeftPanelOpen ? 'Hide activities panel' : 'Show activities panel'}
            title={studioLeftPanelOpen ? 'Hide activities panel' : 'Show activities panel'}
            onClick={toggleStudioLeftPanel}
          >
            {studioLeftPanelOpen ? (
              <PanelLeftClose className="size-4" />
            ) : (
              <PanelLeftOpen className="size-4" />
            )}
          </Button>

          <div className="h-5 w-px bg-border" />

          <Input
            value={draft.name}
            disabled={draft.isReadonly}
            onChange={(e) => setDraft((prev) => ({ ...prev, name: e.target.value }))}
            className="h-8 w-36 border-transparent bg-transparent px-2 text-sm font-semibold hover:border-border focus:border-ring sm:w-56"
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

          {/* Local Drafts Switcher */}
          {localDrafts.length > 0 || isDirty ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 gap-1 px-2 text-[11px]"
                  title="Switch between local workflow drafts"
                >
                  <FileEdit className="size-3 text-primary" />
                  <span className="hidden md:inline">Local Drafts</span>
                  <Badge variant="secondary" className="h-4 px-1 text-[9px] tabular">
                    {localDrafts.length}
                  </Badge>
                  <ChevronDown className="size-3 text-muted-foreground" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="start" className="w-72">
                <DropdownMenuLabel className="text-[11px]">
                  Local Temporary Drafts ({localDrafts.length})
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                {localDrafts.length === 0 ? (
                  <p className="px-2 py-2 text-[11px] text-muted-foreground">
                    Unsaved edits auto-save locally to IndexedDB.
                  </p>
                ) : (
                  localDrafts.map((item) => {
                    const isCurrent = item.draftKey === draftKey;
                    return (
                      <div
                        key={item.draftKey}
                        className="flex items-center justify-between gap-1 rounded-md px-1 py-0.5 hover:bg-muted/60"
                      >
                        <button
                          type="button"
                          onClick={() => {
                            if (isCurrent) return;
                            void navigate({
                              to: '/workflows/defindation/$workflowId/edit',
                              params: { workflowId: item.workflowKey },
                            });
                          }}
                          className="flex min-w-0 flex-1 items-center gap-2 rounded px-1.5 py-1 text-left"
                        >
                          <GitBranch className="size-3.5 shrink-0 text-primary" />
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1">
                              <span className="truncate text-xs font-medium text-foreground">
                                {item.name}
                              </span>
                              {isCurrent ? (
                                <Badge variant="info" className="px-1 py-0 text-[9px]">
                                  Open
                                </Badge>
                              ) : null}
                            </div>
                            <p className="truncate font-mono text-[10px] text-muted-foreground">
                              {item.workflowKey === 'new' ? 'New workflow' : item.workflowKey} ·{' '}
                              {item.nodeCount} nodes
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          title="Discard local draft"
                          aria-label={`Discard local draft ${item.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            void deleteWorkflowLocalDraft(scope, item.draftKey).then(() => {
                              if (isCurrent) {
                                setDraft(baselineDraft);
                                setLocalDraftStatus('idle');
                                setFitViewTick((t) => t + 1);
                              }
                              void queryClient.invalidateQueries({
                                queryKey: workflowLocalDraftsQueryKey(scope),
                              });
                              toast.success('Local draft discarded');
                            });
                          }}
                          className="rounded p-1 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                        >
                          <Trash2 className="size-3" />
                        </button>
                      </div>
                    );
                  })
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          ) : null}

          {localDraftStatus === 'saved' || localDraftStatus === 'restored' ? (
            <div className="hidden items-center gap-1.5 xl:inline-flex">
              <span className="inline-flex items-center gap-1 text-[10px] text-success">
                <CheckCircle2 className="size-3" />
                Local draft
              </span>
              {isDirty ? (
                <button
                  type="button"
                  onClick={() => void handleDiscardLocalDraft()}
                  className="text-[10px] text-muted-foreground underline hover:text-foreground"
                >
                  Reset
                </button>
              ) : null}
            </div>
          ) : isDirty ? (
            <span className="hidden text-[10px] text-muted-foreground xl:inline">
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
              disabled={draft.isReadonly}
              onClick={() => void handleSaveLocalExplicit()}
              title="Save temporary local draft in browser"
            >
              <HardDrive className="size-3.5" />
              <span className="hidden xl:inline">Save Local</span>
            </Button>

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

          {/* Desktop Right Panel Toggle */}
          <Button
            size="icon-sm"
            variant={studioRightPanelOpen ? 'secondary' : 'ghost'}
            className="hidden lg:inline-flex"
            aria-label={studioRightPanelOpen ? 'Hide inspector panel' : 'Show inspector panel'}
            title={studioRightPanelOpen ? 'Hide inspector panel' : 'Show inspector panel'}
            onClick={toggleStudioRightPanel}
          >
            {studioRightPanelOpen ? (
              <PanelRightClose className="size-4" />
            ) : (
              <PanelRightOpen className="size-4" />
            )}
          </Button>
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

      {/* Studio Workspace (Collapsible Left + Wide Canvas + Collapsible Right) */}
      <div
        className={`grid min-h-0 flex-1 grid-cols-1 grid-rows-[minmax(0,1fr)] overflow-hidden ${gridColsClass}`}
      >
        {/* Left: Activity Palette (Desktop) */}
        {studioLeftPanelOpen ? (
          <ActivityPalette
            descriptors={descriptors}
            isLoading={descriptorsQuery.isLoading}
            onAddActivity={handleAddFromPalette}
            className="hidden lg:flex"
          />
        ) : null}

        {/* Center: React Flow Canvas */}
        <div
          className="relative h-full min-h-0 w-full overflow-hidden"
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={handleDropOnCanvas}
        >
          {/* Floating reopen pills when desktop panels are collapsed */}
          {!studioLeftPanelOpen ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={toggleStudioLeftPanel}
              className="absolute left-3 top-3 z-10 hidden h-7 gap-1.5 bg-card/90 px-2.5 text-[11px] shadow-xs backdrop-blur lg:inline-flex"
            >
              <PanelLeftOpen className="size-3.5" />
              Activities
            </Button>
          ) : null}

          {!studioRightPanelOpen ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={toggleStudioRightPanel}
              className="absolute right-3 top-3 z-10 hidden h-7 gap-1.5 bg-card/90 px-2.5 text-[11px] shadow-xs backdrop-blur lg:inline-flex"
            >
              <PanelRightOpen className="size-3.5" />
              Inspector
            </Button>
          ) : null}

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
        {studioRightPanelOpen ? (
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
        ) : null}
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

      {/* Unsaved Changes Exit Confirmation Dialog */}
      <Dialog
        open={blocker.status === 'blocked'}
        onOpenChange={(open) => {
          if (!open && blocker.status === 'blocked') {
            blocker.reset?.();
          }
        }}
      >
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <FileEdit className="size-4 text-warning" />
              Unsaved Workflow Changes
            </DialogTitle>
            <DialogDescription>
              You have unsaved edits in <strong className="text-foreground">{draft.name || draft.definitionId}</strong>.
              Your changes are saved temporarily as a local browser draft so you can resume anytime, or
              you can save them to the server before leaving.
            </DialogDescription>
          </DialogHeader>

          <div className="rounded-lg border border-border/80 bg-muted/35 px-3 py-2.5 text-xs text-muted-foreground">
            Choosing <strong className="text-foreground">Keep Local Draft &amp; Leave</strong> preserves
            your edits independently per workflow (including New Workflow and existing definitions) in
            temporary local storage.
          </div>

          <DialogFooter className="flex flex-col gap-2 sm:flex-row sm:justify-between">
            <Button
              type="button"
              variant="ghost"
              className="text-destructive hover:bg-destructive/10 hover:text-destructive"
              disabled={saveMut.isPending}
              onClick={() => void handleBlockerDiscard()}
            >
              <Trash2 className="size-3.5" />
              Discard Changes
            </Button>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={saveMut.isPending}
                onClick={() => blocker.reset?.()}
              >
                Stay
              </Button>
              <Button
                type="button"
                variant="secondary"
                disabled={saveMut.isPending}
                onClick={() => void handleBlockerKeepLocal()}
              >
                <HardDrive className="size-3.5" />
                Keep Local Draft &amp; Leave
              </Button>
              <Can I="update" a="Workflow">
                <Button
                  type="button"
                  disabled={saveMut.isPending || draft.isReadonly}
                  onClick={() => void handleBlockerSaveServer()}
                >
                  <CloudUpload className="size-3.5" />
                  {saveMut.isPending ? 'Saving...' : 'Save to Server & Leave'}
                </Button>
              </Can>
            </div>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Server Newer Version vs Local Draft Choice Dialog */}
      <Dialog open={Boolean(serverConflict)} onOpenChange={() => undefined}>
        <DialogContent className="max-w-lg" onEscapeKeyDown={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-warning" />
              Newer Server Version Available
            </DialogTitle>
            <DialogDescription>
              The server has a newer version of{' '}
              <strong className="text-foreground">{serverConflict?.serverDraft.name}</strong> than
              the local temporary draft saved in your browser. Choose which version to load in Studio.
            </DialogDescription>
          </DialogHeader>

          {serverConflict ? (
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="space-y-1 rounded-xl border border-primary/40 bg-primary/5 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">Server Latest</span>
                  <Badge variant="info" className="font-mono text-[10px]">
                    v{serverConflict.serverDraft.version}
                  </Badge>
                </div>
                <p className="truncate text-xs text-foreground">{serverConflict.serverDraft.name}</p>
                <p className="text-[11px] text-muted-foreground tabular">
                  {flattenActivities(serverConflict.serverDraft.activities, descriptorsMap).length}{' '}
                  nodes · {serverConflict.serverDraft.isPublished ? 'Published' : 'Draft'}
                </p>
              </div>

              <div className="space-y-1 rounded-xl border border-border bg-muted/35 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">Local Draft</span>
                  <Badge variant="outline" className="font-mono text-[10px]">
                    from v{serverConflict.localRecord.baseVersion}
                  </Badge>
                </div>
                <p className="truncate text-xs text-foreground">{serverConflict.localRecord.name}</p>
                <p className="text-[11px] text-muted-foreground tabular">
                  {serverConflict.localRecord.nodeCount} nodes · saved{' '}
                  {formatDate(serverConflict.localRecord.savedAt, language)}
                </p>
              </div>
            </div>
          ) : null}

          <DialogFooter className="gap-2">
            <Button type="button" variant="outline" onClick={() => void handleKeepLocalConflictDraft()}>
              <HardDrive className="size-3.5" />
              Keep Editing Local Draft
            </Button>
            <Button type="button" onClick={() => void handleLoadNewServerVersion()}>
              <RefreshCw className="size-3.5" />
              Render New Server Version (v{serverConflict?.serverDraft.version})
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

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
