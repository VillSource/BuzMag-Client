import { parseElsaWorkflowJson } from '@/modules/workflows/adapters/workflow-adapter';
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
} from '@xyflow/react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronDown,
  CircleDot,
  CloudUpload,
  Code2,
  Download,
  FileEdit,
  Flag,
  GitBranch,
  HardDrive,
  History,
  LayoutGrid,
  ListOrdered,
  PanelLeft,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRight,
  PanelRightClose,
  PanelRightOpen,
  Play,
  Plus,
  RefreshCw,
  Rocket,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  Upload,
  X,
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
import { CreateWorkflowDialog } from '@/modules/workflows/components/create-workflow-dialog';
import { ElsaActivityNode } from '@/modules/workflows/components/elsa-activity-node';
import { ElsaConnectionEdge } from '@/modules/workflows/components/elsa-connection-edge';
import { ElsaSequenceStepNode } from '@/modules/workflows/components/elsa-sequence-step-node';
import { ElsaStateNode } from '@/modules/workflows/components/elsa-state-node';
import { ElsaTransitionEdge } from '@/modules/workflows/components/elsa-transition-edge';
import { LabeledGroupNode } from '@/modules/workflows/components/labeled-group-node';
import { StatePropertyForm } from '@/modules/workflows/components/state-property-form';
import { TransitionPropertyForm } from '@/modules/workflows/components/transition-property-form';
import { WorkflowConfirmDialog } from '@/modules/workflows/components/workflow-confirm-dialog';
import { WorkflowExecuteDialog } from '@/modules/workflows/components/workflow-execute-dialog';
import { WorkflowInputOutputPanel } from '@/modules/workflows/components/workflow-input-output-panel';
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
  ElsaGroupNodeData,
  ElsaStateMachineState,
  ElsaStateMachineTransition,
  ElsaWorkflowKind,
  LinkedWorkflowDefinitionModel,
  WorkflowStudioDraftState,
} from '@/modules/workflows/types/elsa.types';
import {
  addActivityToTree,
  addConnectionInTree,
  buildSaveWorkflowRequest,
  cloneActivityInTree,
  cloneSequenceStep,
  cloneStateMachineState,
  collectAllWorkflowActivities,
  computeNestedAutoLayout,
  computeSequencePositions,
  computeStateMachinePositions,
  createActivityFromDescriptor,
  createEmptyDraftState,
  createStateMachineState,
  createStateTransition,
  deleteActivityInTree,
  deleteEdgeInTree,
  deleteSequenceStep,
  draftStateToReactFlow,
  ensureDraftState,
  findActivityInTree,
  getWorkflowKindMeta,
  insertSequenceStep,
  modelToDraftState,
  moveSequenceStep,
  renameStateInDraft,
  reorderTransitionFromState,
  rootTypeToWorkflowKind,
  setInitialStateInDraft,
  syncDraftInputRefs,
  syncDraftVariableRefs,
  syncFlowNodesToTree,
  syncStateNodesToDraft,
  updateActivityInTree,
  type ElsaStudioEdge,
  type ElsaStudioNode,
} from '@/modules/workflows/utils/flowchart-mapper';
import {
  deleteWorkflowLocalDraft,
  getWorkflowLocalDraft,
  listWorkflowLocalDrafts,
  makeWorkflowDraftKey,
  saveWorkflowLocalDraft,
  workflowLocalDraftEntryQueryKey,
  workflowLocalDraftsQueryKey,
  type WorkflowLocalDraftRecord,
} from '@/modules/workflows/utils/workflow-local-drafts';

const NODE_TYPES = {
  elsaActivity: ElsaActivityNode,
  labeledGroup: LabeledGroupNode,
  elsaSequenceStep: ElsaSequenceStepNode,
  elsaState: ElsaStateNode,
};
const EDGE_TYPES = {
  elsaConnection: ElsaConnectionEdge,
  elsaTransition: ElsaTransitionEdge,
};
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
  requestedKind,
}: {
  workflowId: string;
  requestedVersion: string | undefined;
  requestedKind: string | undefined;
}) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const scope = useWorkflowScope();
  const invalidate = useWorkflowInvalidate();
  const language = useShellConfigStore((state) => state.language);
  const reactFlow = useReactFlow<ElsaStudioNode, ElsaStudioEdge>();
  const nodesInitialized = useNodesInitialized();
  const isNew = workflowId === 'new';
  const parsedRequestedKind: ElsaWorkflowKind = rootTypeToWorkflowKind(
    requestedKind === 'sequence'
      ? 'Elsa.Sequence'
      : requestedKind === 'statemachine'
        ? 'Elsa.StateMachine'
        : 'Elsa.Flowchart',
  );

  // Persistent Desktop Studio Side Panel State
  const studioLeftPanelOpen = useWorkflowsStore((state) => state.studioLeftPanelOpen);
  const studioRightPanelOpen = useWorkflowsStore((state) => state.studioRightPanelOpen);
  const toggleStudioLeftPanel = useWorkflowsStore((state) => state.toggleStudioLeftPanel);
  const toggleStudioRightPanel = useWorkflowsStore((state) => state.toggleStudioRightPanel);

  const initialStub = useMemo(
    () => createEmptyDraftState(workflowId, { workflowKind: isNew ? parsedRequestedKind : 'flowchart' }),
    [workflowId, isNew, parsedRequestedKind],
  );
  const [draft, setDraft] = useState<WorkflowStudioDraftState>(initialStub);
  const [baselineDraft, setBaselineDraft] = useState<WorkflowStudioDraftState>(initialStub);
  const [nodes, setNodes, onNodesChange] = useNodesState<ElsaStudioNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<ElsaStudioEdge>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [selectedTransitionId, setSelectedTransitionId] = useState<string | null>(null);
  const [sequenceInsertIndex, setSequenceInsertIndex] = useState<number | null>(null);
  const [newWorkflowPromptOpen, setNewWorkflowPromptOpen] = useState(false);
  const [collapsedGroupIds, setCollapsedGroupIds] = useState<Set<string>>(() => new Set());
  const [inspectorTab, setInspectorTab] = useState<'activity' | 'variables' | 'io' | 'settings'>(
    'activity',
  );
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
  const [isSavingWorkflow, setIsSavingWorkflow] = useState(false);

  const selectedNodeIdRef = useRef<string | null>(null);
  selectedNodeIdRef.current = selectedNodeId;
  const selectedTransitionIdRef = useRef<string | null>(null);
  selectedTransitionIdRef.current = selectedTransitionId;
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
  const autoSaveTimerRef = useRef<number | null>(null);
  const localDraftEpochRef = useRef(0);

  const cancelPendingLocalAutoSave = useCallback(() => {
    localDraftEpochRef.current += 1;
    if (autoSaveTimerRef.current !== null) {
      window.clearTimeout(autoSaveTimerRef.current);
      autoSaveTimerRef.current = null;
    }
  }, []);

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
    staleTime: 0,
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
    queryKey: workflowLocalDraftEntryQueryKey(scope, draftKey),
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
    cancelPendingLocalAutoSave();
    hydratedContextKeyRef.current = null;
    hydratedServerIdRef.current = null;
    hydratedLabelsKeyRef.current = null;
    acknowledgedServerIdRef.current = null;
    lastFittedTickRef.current = 0;
    skipBlockerRef.current = false;
    leavingViaBlockerRef.current = false;
    setSelectedNodeId(null);
    setSelectedTransitionId(null);
    setSequenceInsertIndex(null);
    setNewWorkflowPromptOpen(false);
    setCollapsedGroupIds(new Set());
    setServerConflict(null);
    setLocalDraftStatus('idle');
    setIsHydrated(false);
  }, [workflowId, requestedVersionNum, scope.tenantId, scope.effectiveUserId, cancelPendingLocalAutoSave]);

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
      if (existingLocal) {
        const restored = ensureDraftState(existingLocal.draft);
        setBaselineDraft(
          createEmptyDraftState('new', { workflowKind: restored.workflowKind }),
        );
        setDraft(restored);
        const ageMs = Date.now() - Date.parse(existingLocal.savedAt);
        if (!Number.isFinite(ageMs) || ageMs > 5_000) {
          setLocalDraftStatus('restored');
          toast.info('Local draft restored', {
            description: `Resumed unsaved new workflow "${existingLocal.name}".`,
          });
        } else {
          setLocalDraftStatus('saved');
        }
      } else {
        setBaselineDraft(initialStub);
        setDraft(initialStub);
        setLocalDraftStatus('idle');
        setNewWorkflowPromptOpen(true);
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
        setDraft(ensureDraftState(existingLocal.draft));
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
        if (!liveStateRef.current.isDirty) {
          setDraft(serverDraft);
        }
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
            workflowKind: live.draft.workflowKind,
            baseVersion: live.baselineDraft.version,
            baseVersionId: live.baselineDraft.id,
            baseUpdatedAt: null,
            savedAt: new Date().toISOString(),
            nodeCount:
              live.draft.workflowKind === 'statemachine'
                ? live.draft.states.length
                : collectAllWorkflowActivities(live.draft, live.descriptorsMap).length,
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
      workflowKind: draft.workflowKind,
      baseVersion: isNew ? 1 : Number(activeDefinition?.version ?? baselineDraft.version ?? 1),
      baseVersionId: isNew ? '' : (activeDefinition?.id ?? baselineDraft.id ?? ''),
      baseUpdatedAt: activeDefinition?.createdAt ?? null,
      acknowledgedServerVersionId: ackServerId ?? acknowledgedServerIdRef.current ?? null,
      savedAt: new Date().toISOString(),
      nodeCount:
        draft.workflowKind === 'statemachine'
          ? draft.states.length
          : collectAllWorkflowActivities(draft, descriptorsMap).length,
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
    cancelPendingLocalAutoSave();
    const record = buildLocalDraftRecord();
    await saveWorkflowLocalDraft(scope, record);
    queryClient.setQueryData(workflowLocalDraftEntryQueryKey(scope, record.draftKey), record);
    setLocalDraftStatus('saved');
    void queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
  }, [cancelPendingLocalAutoSave, isHydrated, isDirty, buildLocalDraftRecord, scope, queryClient]);

  // Debounced temporary local auto-save whenever dirty
  const serializedDraft = useMemo(() => JSON.stringify(draft), [draft]);
  useEffect(() => {
    if (!isHydrated || !isDirty || serverConflict || isSavingWorkflow) return;
    const epoch = localDraftEpochRef.current;
    setLocalDraftStatus('saving');
    autoSaveTimerRef.current = window.setTimeout(() => {
      autoSaveTimerRef.current = null;
      if (localDraftEpochRef.current !== epoch) return;
      const record = buildLocalDraftRecord();
      void saveWorkflowLocalDraft(scope, record)
        .then(() => {
          if (localDraftEpochRef.current !== epoch) return;
          queryClient.setQueryData(workflowLocalDraftEntryQueryKey(scope, record.draftKey), record);
          setLocalDraftStatus('saved');
          void queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
        })
        .catch(() => {
          // Non-fatal IndexedDB failure
        });
    }, 400);
    return () => {
      if (autoSaveTimerRef.current !== null) {
        window.clearTimeout(autoSaveTimerRef.current);
        autoSaveTimerRef.current = null;
      }
    };
  }, [
    serializedDraft,
    isHydrated,
    isDirty,
    serverConflict,
    isSavingWorkflow,
    buildLocalDraftRecord,
    scope,
    queryClient,
  ]);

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
        if (prev.workflowKind === 'sequence') {
          return {
            ...prev,
            activities: deleteSequenceStep(prev.activities, nodeId, descriptorsMap),
          };
        }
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
      const rootNodeId = draft.rootNodeId || `${draft.definitionId}:${draft.rootId || 'flowchart'}`;
      if (draft.workflowKind === 'statemachine') {
        const clonedState = cloneStateMachineState(draft.states, nodeId, rootNodeId);
        if (!clonedState) return;
        setDraft((prev) => ({
          ...prev,
          states: [...prev.states, clonedState],
        }));
        setSelectedNodeId(clonedState.id);
        setSelectedTransitionId(null);
        setInspectorTab('activity');
        toast.success('State cloned');
        return;
      }

      const res =
        draft.workflowKind === 'sequence'
          ? cloneSequenceStep(draft.activities, nodeId, rootNodeId, descriptorsMap)
          : cloneActivityInTree(draft.activities, nodeId, rootNodeId, descriptorsMap);
      if (!res.cloned) return;
      setDraft((prev) => ({
        ...prev,
        activities: res.activities,
      }));
      setSelectedNodeId(res.cloned.id);
      setSelectedTransitionId(null);
      setInspectorTab('activity');
      toast.success('Activity cloned');
    },
    [
      draft.isReadonly,
      draft.workflowKind,
      draft.rootNodeId,
      draft.definitionId,
      draft.rootId,
      draft.states,
      draft.activities,
      descriptorsMap,
    ],
  );

  const handleMoveSequenceStep = useCallback(
    (nodeId: string, direction: 'up' | 'down') => {
      if (draft.isReadonly) return;
      setDraft((prev) => ({
        ...prev,
        activities: moveSequenceStep(prev.activities, nodeId, direction, descriptorsMap),
      }));
    },
    [draft.isReadonly, descriptorsMap],
  );

  const handleInsertSequenceAfter = useCallback(
    (insertIndex: number) => {
      if (draft.isReadonly) return;
      setSequenceInsertIndex(insertIndex);
      if (!studioLeftPanelOpen) {
        toggleStudioLeftPanel();
      }
      if (typeof window !== 'undefined' && window.innerWidth < 1024) {
        setMobilePaletteOpen(true);
      }
      toast.info(`Pick an activity to insert at Step #${insertIndex + 1}`);
    },
    [draft.isReadonly, studioLeftPanelOpen, toggleStudioLeftPanel],
  );

  const handleAddState = useCallback(
    (options?: { isInitial?: boolean; isFinal?: boolean }) => {
      if (draft.isReadonly) return;
      const rootSmNodeId = draft.rootNodeId || `${draft.definitionId}:${draft.rootId || 'statemachine'}`;
      const offset = draft.states.length * 42;
      const pos = reactFlow.screenToFlowPosition({
        x: window.innerWidth * 0.45 + (offset % 140),
        y: window.innerHeight * 0.4 + (offset % 140),
      });
      const created = createStateMachineState(draft.states, rootSmNodeId, pos, options);
      setDraft((prev) => {
        const nextStates = created.isInitial
          ? prev.states.map((s) => ({ ...s, isInitial: false }))
          : prev.states;
        return {
          ...prev,
          initialState: created.isInitial ? created.name : prev.initialState || created.name,
          states: [...nextStates, created],
        };
      });
      setSelectedNodeId(created.id);
      setSelectedTransitionId(null);
      setInspectorTab('activity');
    },
    [draft.isReadonly, draft.rootNodeId, draft.definitionId, draft.rootId, draft.states, reactFlow],
  );

  const handleSetInitialState = useCallback(
    (stateId: string) => {
      if (draft.isReadonly) return;
      setDraft((prev) => setInitialStateInDraft(prev, stateId));
    },
    [draft.isReadonly],
  );

  const handleToggleFinalState = useCallback(
    (stateId: string) => {
      if (draft.isReadonly) return;
      setDraft((prev) => ({
        ...prev,
        states: prev.states.map((s) =>
          s.id === stateId ? { ...s, isFinal: !Boolean(s.isFinal) } : s,
        ),
      }));
    },
    [draft.isReadonly],
  );

  const handleDeleteState = useCallback(
    (stateId: string) => {
      if (draft.isReadonly) return;
      setDraft((prev) => {
        const target = prev.states.find((s) => s.id === stateId);
        if (!target) return prev;
        const remainingStates = prev.states.filter((s) => s.id !== stateId);
        const remainingTransitions = prev.transitions.filter(
          (t) => t.from !== target.name && t.to !== target.name,
        );
        const nextInitial =
          prev.initialState === target.name ? (remainingStates[0]?.name ?? '') : prev.initialState;
        return {
          ...prev,
          initialState: nextInitial,
          states: remainingStates.map((s) => ({
            ...s,
            isInitial: Boolean(nextInitial && s.name === nextInitial),
          })),
          transitions: remainingTransitions,
        };
      });
      setSelectedNodeId((prev) => (prev === stateId ? null : prev));
    },
    [draft.isReadonly],
  );

  const handleRenameState = useCallback(
    (stateId: string, nextName: string) => {
      if (draft.isReadonly) return;
      setDraft((prev) => renameStateInDraft(prev, stateId, nextName));
    },
    [draft.isReadonly],
  );

  const handleUpdateState = useCallback(
    (nextState: ElsaStateMachineState) => {
      if (draft.isReadonly) return;
      setDraft((prev) => ({
        ...prev,
        states: prev.states.map((s) => (s.id === nextState.id ? nextState : s)),
      }));
    },
    [draft.isReadonly],
  );

  const handleSelectTransition = useCallback((transitionId: string) => {
    setSelectedTransitionId(transitionId);
    setSelectedNodeId(null);
    setInspectorTab('activity');
  }, []);

  const handleDeleteTransition = useCallback(
    (transitionId: string) => {
      if (draft.isReadonly) return;
      setDraft((prev) => ({
        ...prev,
        transitions: prev.transitions.filter((t) => t.id !== transitionId),
      }));
      setSelectedTransitionId((prev) => (prev === transitionId ? null : prev));
    },
    [draft.isReadonly],
  );

  const handleAddTransitionBetweenStates = useCallback(
    (fromStateName: string, toStateName: string) => {
      if (draft.isReadonly) return;
      const rootSmNodeId = draft.rootNodeId || `${draft.definitionId}:${draft.rootId || 'statemachine'}`;
      const created = createStateTransition(
        draft.transitions,
        fromStateName,
        toStateName,
        rootSmNodeId,
        true,
      );
      setDraft((prev) => ({
        ...prev,
        transitions: [...prev.transitions, created],
      }));
      setSelectedTransitionId(created.id);
      setSelectedNodeId(null);
      setInspectorTab('activity');
    },
    [draft.isReadonly, draft.rootNodeId, draft.definitionId, draft.rootId, draft.transitions],
  );

  const handleUpdateTransition = useCallback(
    (nextTransition: ElsaStateMachineTransition) => {
      if (draft.isReadonly) return;
      setDraft((prev) => ({
        ...prev,
        transitions: prev.transitions.map((t) => (t.id === nextTransition.id ? nextTransition : t)),
      }));
    },
    [draft.isReadonly],
  );

  const handleReorderTransition = useCallback(
    (transitionId: string, direction: 'up' | 'down') => {
      if (draft.isReadonly) return;
      setDraft((prev) => ({
        ...prev,
        transitions: reorderTransitionFromState(prev.transitions, transitionId, direction),
      }));
    },
    [draft.isReadonly],
  );

  const handleDeleteEdge = useCallback(
    (edgeId: string) => {
      setEdges((prevEdges) => {
        const targetEdge = prevEdges.find((e) => e.id === edgeId);
        if (targetEdge && targetEdge.type !== 'elsaTransition') {
          const data = targetEdge.data as { sourcePort?: string; targetPort?: string } | undefined;
          const sourcePort = targetEdge.sourceHandle || data?.sourcePort || 'Done';
          const targetPort = targetEdge.targetHandle || data?.targetPort || 'In';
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

  // Sync draft + descriptors -> React Flow nodes & edges (NEVER triggered by selectedNodeId or selectedTransitionId!)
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
        onMoveSequenceStep: handleMoveSequenceStep,
        onInsertSequenceAfter: handleInsertSequenceAfter,
        onSetInitialState: handleSetInitialState,
        onToggleFinalState: handleToggleFinalState,
        onCloneState: handleCloneNode,
        onDeleteState: handleDeleteState,
        onSelectTransition: handleSelectTransition,
        onDeleteTransition: handleDeleteTransition,
      },
    );

    const activeSelNodeId = selectedNodeIdRef.current;
    const activeSelEdgeId = selectedTransitionIdRef.current;
    setNodes(
      mappedNodes.map((n) => ({
        ...n,
        selected: activeSelNodeId ? n.id === activeSelNodeId : false,
      })),
    );
    setEdges(
      mappedEdges.map((e) => ({
        ...e,
        selected: activeSelEdgeId ? e.id === activeSelEdgeId : false,
      })),
    );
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
    handleMoveSequenceStep,
    handleInsertSequenceAfter,
    handleSetInitialState,
    handleToggleFinalState,
    handleDeleteState,
    handleSelectTransition,
    handleDeleteTransition,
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

  useEffect(() => {
    setEdges((prev) => {
      let changed = false;
      const next = prev.map((e) => {
        const nextSelected = selectedTransitionId ? e.id === selectedTransitionId : false;
        if (Boolean(e.selected) === nextSelected) return e;
        changed = true;
        return { ...e, selected: nextSelected };
      });
      return changed ? next : prev;
    });
  }, [selectedTransitionId, setEdges]);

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
        const rootNodeId = prev.rootNodeId || `${prev.definitionId}:${prev.rootId || 'flowchart'}`;
        if (prev.workflowKind === 'statemachine') {
          return {
            ...prev,
            states: syncStateNodesToDraft(prev.states, allNodes, rootNodeId),
          };
        }
        return {
          ...prev,
          activities: syncFlowNodesToTree(prev.activities, allNodes, rootNodeId, descriptorsMap),
        };
      });
    },
    [descriptorsMap],
  );

  const handleConnect = useCallback(
    (connection: Connection) => {
      if (!connection.source || !connection.target || draft.isReadonly) return;

      if (draft.workflowKind === 'sequence') return;

      if (draft.workflowKind === 'statemachine') {
        const fromState = draft.states.find((s) => s.id === connection.source);
        const toState = draft.states.find((s) => s.id === connection.target);
        if (!fromState || !toState) return;
        handleAddTransitionBetweenStates(fromState.name, toState.name);
        return;
      }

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
    [
      draft.isReadonly,
      draft.workflowKind,
      draft.states,
      draft.activities,
      draft.connections,
      descriptorsMap,
      handleAddTransitionBetweenStates,
      handleDeleteEdge,
      setEdges,
    ],
  );

  const addActivityToCanvas = useCallback(
    (
      descriptor: ActivityDescriptor,
      position: { x: number; y: number },
      targetContainer?: { containerActivityId: string; slotKey?: string; localPosition: { x: number; y: number } } | null,
      sequenceIdx?: number,
    ) => {
      if (draft.isReadonly) return;
      const rootNodeId = draft.rootNodeId || `${draft.definitionId}:${draft.rootId || 'flowchart'}`;

      if (draft.workflowKind === 'statemachine') {
        const selState = selectedNodeIdRef.current
          ? draft.states.find((s) => s.id === selectedNodeIdRef.current)
          : null;
        if (selState) {
          const newAct = createActivityFromDescriptor(
            descriptor,
            selState.nodeId,
            { x: 0, y: 0 },
            [],
          );
          const targetSlot = !selState.entry ? 'entry' : !selState.exit ? 'exit' : null;
          if (targetSlot) {
            setDraft((prev) => ({
              ...prev,
              states: prev.states.map((s) =>
                s.id === selState.id ? { ...s, [targetSlot]: newAct } : s,
              ),
            }));
            toast.success(`Attached as ${targetSlot.toUpperCase()} activity on "${selState.name}"`);
            setInspectorTab('activity');
            return;
          }
        }

        const selTr = selectedTransitionIdRef.current
          ? draft.transitions.find((t) => t.id === selectedTransitionIdRef.current)
          : null;
        if (selTr) {
          const newAct = createActivityFromDescriptor(
            descriptor,
            `${rootNodeId}:${selTr.id}`,
            { x: 0, y: 0 },
            [],
          );
          const targetSlot =
            descriptor.kind === 'Trigger' && !selTr.trigger
              ? 'trigger'
              : !selTr.action
                ? 'action'
                : !selTr.trigger
                  ? 'trigger'
                  : null;
          if (targetSlot) {
            setDraft((prev) => ({
              ...prev,
              transitions: prev.transitions.map((t) =>
                t.id === selTr.id ? { ...t, [targetSlot]: newAct } : t,
              ),
            }));
            toast.success(
              `Attached as ${targetSlot.toUpperCase()} on transition "${selTr.displayName || selTr.name || selTr.to}"`,
            );
            setInspectorTab('activity');
            return;
          }
        }

        toast.info('Select an empty State or Transition slot', {
          description:
            'In State Machine mode, add State nodes from the top of the palette or select a State/Transition to configure its Entry, Exit, Trigger, or Action activity.',
        });
        return;
      }

      if (draft.workflowKind === 'sequence') {
        if (targetContainer) {
          const res = addActivityToTree(
            draft.activities,
            descriptor,
            targetContainer.localPosition,
            rootNodeId,
            targetContainer.containerActivityId,
            targetContainer.slotKey,
            descriptorsMap,
          );
          const laidOut = computeSequencePositions(res.activities, descriptorsMap);
          setDraft((prev) => ({ ...prev, activities: laidOut }));
          setSelectedNodeId(res.created.id);
          setSelectedTransitionId(null);
          setSequenceInsertIndex(null);
          setInspectorTab('activity');
          return;
        }
        const idx = sequenceIdx ?? draft.activities.length;
        const res = insertSequenceStep(draft.activities, descriptor, idx, rootNodeId, descriptorsMap);
        setDraft((prev) => ({ ...prev, activities: res.activities }));
        setSelectedNodeId(res.created.id);
        setSelectedTransitionId(null);
        setSequenceInsertIndex(null);
        setInspectorTab('activity');
        return;
      }

      const res = addActivityToTree(
        draft.activities,
        descriptor,
        targetContainer ? targetContainer.localPosition : position,
        rootNodeId,
        targetContainer?.containerActivityId,
        targetContainer?.slotKey,
        descriptorsMap,
      );
      setDraft((prev) => ({ ...prev, activities: res.activities }));
      setSelectedNodeId(res.created.id);
      setSelectedTransitionId(null);
      setSequenceInsertIndex(null);
      setInspectorTab('activity');
    },
    [
      draft.isReadonly,
      draft.workflowKind,
      draft.rootNodeId,
      draft.definitionId,
      draft.rootId,
      draft.states,
      draft.transitions,
      draft.activities,
      descriptorsMap,
    ],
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

      const offset = collectAllWorkflowActivities(draft, descriptorsMap).length * 32;
      const center = reactFlow.screenToFlowPosition({
        x: window.innerWidth * 0.45 + (offset % 120),
        y: window.innerHeight * 0.4 + (offset % 120),
      });
      addActivityToCanvas(
        descriptor,
        center,
        selectedGroupTarget,
        draft.workflowKind === 'sequence'
          ? (sequenceInsertIndex ?? draft.activities.length)
          : undefined,
      );
      setMobilePaletteOpen(false);
    },
    [
      addActivityToCanvas,
      draft,
      descriptorsMap,
      nodes,
      reactFlow,
      selectedNodeId,
      sequenceInsertIndex,
    ],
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

      let sequenceIdx: number | undefined;
      if (draft.workflowKind === 'sequence' && !containerTarget) {
        const topNodes = nodes
          .filter((n) => !n.parentId)
          .sort((a, b) => a.position.y - b.position.y);
        const foundIdx = topNodes.findIndex((n) => {
          const h = n.measured?.height ?? n.height ?? 120;
          return flowPos.y < n.position.y + h / 2;
        });
        sequenceIdx = foundIdx === -1 ? topNodes.length : foundIdx;
      }

      addActivityToCanvas(descriptor, flowPos, containerTarget, sequenceIdx);
    },
    [addActivityToCanvas, descriptorsMap, nodes, reactFlow, draft.workflowKind],
  );

  const handleAutoLayout = useCallback(() => {
    setDraft((prev) => {
      if (prev.workflowKind === 'statemachine') {
        const positions = computeStateMachinePositions(
          prev.states,
          prev.transitions,
          prev.initialState,
        );
        return {
          ...prev,
          states: prev.states.map((st) => {
            const pos = positions.get(st.id);
            if (!pos) return st;
            return {
              ...st,
              metadata: {
                ...st.metadata,
                designer: { ...st.metadata?.designer, position: pos },
              },
            };
          }),
        };
      }
      if (prev.workflowKind === 'sequence') {
        return {
          ...prev,
          activities: computeSequencePositions(prev.activities, descriptorsMap),
        };
      }
      return {
        ...prev,
        activities: computeNestedAutoLayout(prev.activities, prev.connections, descriptorsMap),
      };
    });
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

  const clearCurrentLocalDraft = useCallback(
    async (extraDraftKeys?: string[]) => {
      cancelPendingLocalAutoSave();
      const keysToClear = Array.from(
        new Set([draftKey, ...(extraDraftKeys ?? [])].filter((k): k is string => Boolean(k))),
      );
      await Promise.all(keysToClear.map((key) => deleteWorkflowLocalDraft(scope, key)));
      for (const key of keysToClear) {
        queryClient.setQueryData(workflowLocalDraftEntryQueryKey(scope, key), null);
      }
      const clearedSet = new Set(keysToClear);
      queryClient.setQueryData<WorkflowLocalDraftRecord[]>(
        workflowLocalDraftsQueryKey(scope),
        (prev) => (prev ? prev.filter((item) => !clearedSet.has(item.draftKey)) : prev),
      );
      setLocalDraftStatus('idle');
      await queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
    },
    [cancelPendingLocalAutoSave, scope, draftKey, queryClient],
  );

  // Save / Publish / Retract / Revert / Delete Version Mutations
  const saveLabelsMut = useMutation(updateDefinitionLabelsMutationOptions());
  const saveMut = useMutation({
    ...saveWorkflowDefinitionMutationOptions(),
    onMutate: () => {
      setIsSavingWorkflow(true);
      cancelPendingLocalAutoSave();
    },
    onSuccess: async (savedModel, variables) => {
      cancelPendingLocalAutoSave();
      const savedDefId = savedModel?.definitionId || draft.definitionId;
      const savedVersionId = savedModel?.id;
      const currentLabelIds = [...draft.labelIds];

      const nextBaseline: WorkflowStudioDraftState = savedModel
        ? modelToDraftState(savedModel, currentLabelIds)
        : {
            ...draft,
            isPublished: Boolean(variables.publish),
          };

      justSavedRef.current = !savedModel?.id;
      if (savedModel?.id) {
        hydratedServerIdRef.current = savedModel.id;
      }
      acknowledgedServerIdRef.current = savedModel?.id ?? null;
      if (savedVersionId) {
        hydratedLabelsKeyRef.current = `${savedVersionId}:${currentLabelIds.join(',')}`;
      }

      setBaselineDraft(nextBaseline);
      setDraft(nextBaseline);

      const extraClearKeys = isNew
        ? ['new', ...(savedDefId && savedDefId !== 'new' ? [savedDefId] : [])]
        : undefined;
      await clearCurrentLocalDraft(extraClearKeys);

      if (savedVersionId && currentLabelIds.length > 0) {
        try {
          await saveLabelsMut.mutateAsync({ id: savedVersionId, labelIds: currentLabelIds });
        } catch {
          // Non-fatal if label update fails
        }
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
    onSettled: () => {
      setIsSavingWorkflow(false);
    },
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
    onMutate: () => {
      cancelPendingLocalAutoSave();
    },
    onSuccess: async (updated) => {
      if (updated) {
        const nextState = modelToDraftState(updated, draft.labelIds);
        setBaselineDraft(nextState);
        setDraft(nextState);
        setFitViewTick((t) => t + 1);
      }
      await clearCurrentLocalDraft();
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
    cancelPendingLocalAutoSave();
    const record = buildLocalDraftRecord();
    await saveWorkflowLocalDraft(scope, record);
    queryClient.setQueryData(workflowLocalDraftEntryQueryKey(scope, record.draftKey), record);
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
      const nextDraft = parseElsaWorkflowJson(jsonEditorText, { labelIds: draft.labelIds }).draft;
      setDraft(nextDraft);
      setSelectedNodeId(null);
      setSelectedTransitionId(null);
      setSequenceInsertIndex(null);
      setFitViewTick((t) => t + 1);
      setJsonModalOpen(false);
      toast.success(`${getWorkflowKindMeta(nextDraft.workflowKind).label} updated from JSON`);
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
    setDraft(baselineDraft);
    await clearCurrentLocalDraft();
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
    queryClient.setQueryData(
      workflowLocalDraftEntryQueryKey(scope, updatedRecord.draftKey),
      updatedRecord,
    );
    void queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
    setBaselineDraft(serverConflict.serverDraft);
    setDraft(ensureDraftState(serverConflict.localRecord.draft));
    setLocalDraftStatus('restored');
    setFitViewTick((t) => t + 1);
    setServerConflict(null);
    toast.info('Kept editing local draft', {
      description: `Saving later will write to newest version (v${serverConflict.serverDraft.version}).`,
    });
  };

  const handleLoadNewServerVersion = async () => {
    if (!serverConflict) return;
    cancelPendingLocalAutoSave();
    setBaselineDraft(serverConflict.serverDraft);
    setDraft(serverConflict.serverDraft);
    await deleteWorkflowLocalDraft(scope, serverConflict.localRecord.draftKey);
    queryClient.setQueryData(
      workflowLocalDraftEntryQueryKey(scope, serverConflict.localRecord.draftKey),
      null,
    );
    queryClient.setQueryData<WorkflowLocalDraftRecord[]>(
      workflowLocalDraftsQueryKey(scope),
      (prev) =>
        prev
          ? prev.filter((item) => item.draftKey !== serverConflict.localRecord.draftKey)
          : prev,
    );
    await queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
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
    () => collectAllWorkflowActivities(draft, descriptorsMap),
    [draft, descriptorsMap],
  );

  const selectedActivity = useMemo(
    () =>
      draft.workflowKind !== 'statemachine' && selectedNodeId
        ? findActivityInTree(draft.activities, selectedNodeId, descriptorsMap)
        : null,
    [draft.workflowKind, draft.activities, selectedNodeId, descriptorsMap],
  );

  const selectedState = useMemo(
    () =>
      draft.workflowKind === 'statemachine' && selectedNodeId
        ? (draft.states.find((s) => s.id === selectedNodeId) ?? null)
        : null,
    [draft.workflowKind, draft.states, selectedNodeId],
  );

  const selectedTransition = useMemo(
    () =>
      draft.workflowKind === 'statemachine' && selectedTransitionId
        ? (draft.transitions.find((t) => t.id === selectedTransitionId) ?? null)
        : null,
    [draft.workflowKind, draft.transitions, selectedTransitionId],
  );

  const selectedStateOutboundTransitions = useMemo(() => {
    if (!selectedState) return [];
    return draft.transitions.filter((t) => t.from === selectedState.name);
  }, [draft.transitions, selectedState]);

  const selectedTransitionSiblings = useMemo(() => {
    if (!selectedTransition) return { index: 0, count: 1 };
    const siblings = draft.transitions.filter((t) => t.from === selectedTransition.from);
    const idx = siblings.findIndex((t) => t.id === selectedTransition.id);
    return { index: Math.max(0, idx), count: Math.max(1, siblings.length) };
  }, [draft.transitions, selectedTransition]);

  const handleVariablesChange = useCallback(
    (nextVariables: WorkflowStudioDraftState['variables']) => {
      setDraft((prev) => syncDraftVariableRefs(prev, nextVariables, descriptorsMap));
    },
    [descriptorsMap],
  );

  const handleDirectNewWorkflowConfirm = async ({
    name,
    description,
    workflowKind,
  }: {
    name: string;
    description: string;
    workflowKind: ElsaWorkflowKind;
  }) => {
    const fresh = createEmptyDraftState('new', { workflowKind, name, description });
    const base = createEmptyDraftState('new', { workflowKind });
    setBaselineDraft(base);
    setDraft(fresh);
    setSelectedNodeId(null);
    setSelectedTransitionId(null);
    setSequenceInsertIndex(null);
    setNewWorkflowPromptOpen(false);
    setFitViewTick((t) => t + 1);
    await saveWorkflowLocalDraft(scope, {
      draftKey: 'new',
      workflowKey: 'new',
      definitionId: fresh.definitionId,
      name: fresh.name,
      workflowKind,
      baseVersion: 1,
      baseVersionId: '',
      baseUpdatedAt: null,
      acknowledgedServerVersionId: null,
      savedAt: new Date().toISOString(),
      nodeCount: workflowKind === 'statemachine' ? fresh.states.length : fresh.activities.length,
      draft: fresh,
    });
    setLocalDraftStatus('saved');
    void queryClient.invalidateQueries({ queryKey: workflowLocalDraftsQueryKey(scope) });
  };

  const kindMeta = getWorkflowKindMeta(draft.workflowKind ?? 'flowchart');
  const KindIcon =
    draft.workflowKind === 'sequence'
      ? ListOrdered
      : draft.workflowKind === 'statemachine'
        ? CircleDot
        : GitBranch;

  const paletteHeaderSlot = useMemo(() => {
    if (draft.workflowKind === 'statemachine') {
      return (
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-foreground">State Machine Nodes</span>
            <Badge variant="outline" className="px-1.5 py-0 font-mono text-[9px] tabular">
              {draft.states.length} states
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-1.5">
            <Button
              type="button"
              size="sm"
              disabled={draft.isReadonly}
              onClick={() => handleAddState()}
              className="h-8 text-[11px]"
            >
              <Plus className="size-3.5" />
              Add State
            </Button>
            <Button
              type="button"
              size="sm"
              variant="outline"
              disabled={draft.isReadonly}
              onClick={() => handleAddState({ isFinal: true })}
              className="h-8 text-[11px]"
            >
              <Flag className="size-3.5 text-warning" />
              Final State
            </Button>
          </div>
          <p className="break-words text-[10px] leading-snug text-muted-foreground">
            {selectedState
              ? `Clicking an activity below attaches to ${selectedState.name}'s Entry/Exit.`
              : selectedTransition
                ? 'Clicking an activity below attaches to the selected transition Trigger/Action.'
                : 'Select a State or Transition to attach activities below, or drag handles between states.'}
          </p>
        </div>
      );
    }

    if (draft.workflowKind === 'sequence') {
      return (
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-semibold text-foreground">
              {sequenceInsertIndex !== null
                ? `Inserting at Step #${sequenceInsertIndex + 1}`
                : `Append as Step #${draft.activities.length + 1}`}
            </span>
            {sequenceInsertIndex !== null ? (
              <button
                type="button"
                onClick={() => setSequenceInsertIndex(null)}
                className="inline-flex items-center gap-0.5 text-[10px] text-primary hover:underline"
              >
                <X className="size-3" />
                Reset
              </button>
            ) : null}
          </div>
          <p className="text-[10px] leading-snug text-muted-foreground">
            Click + or drag any activity onto the pipeline to insert in execution order.
          </p>
        </div>
      );
    }

    return null;
  }, [
    draft.workflowKind,
    draft.states.length,
    draft.activities.length,
    draft.isReadonly,
    handleAddState,
    selectedState,
    selectedTransition,
    sequenceInsertIndex,
  ]);

  const inspectorActivityTabTitle =
    draft.workflowKind === 'statemachine'
      ? selectedTransition
        ? 'Transition'
        : 'State'
      : draft.workflowKind === 'sequence'
        ? 'Step'
        : 'Activity';

  const renderInspectorTabs = (headerPaddingClass = '') => (
    <Tabs
      value={inspectorTab}
      onValueChange={(v) => setInspectorTab(v as typeof inspectorTab)}
      className={`flex h-full min-h-0 flex-1 flex-col overflow-hidden ${headerPaddingClass}`}
    >
      <div className="shrink-0 border-b border-border/70 px-3 pt-2.5 pb-2">
        <TabsList className="grid w-full min-w-0 grid-cols-4">
          <TabsTrigger value="activity" className="min-w-0 truncate px-1.5 text-[11px]">
            {inspectorActivityTabTitle}
          </TabsTrigger>
          <TabsTrigger value="variables" className="min-w-0 truncate px-1.5 text-[11px]">
            Vars ({draft.variables.length})
          </TabsTrigger>
          <TabsTrigger value="io" className="min-w-0 truncate px-1.5 text-[11px]">
            I/O ({draft.inputs.length + draft.outputs.length})
          </TabsTrigger>
          <TabsTrigger value="settings" className="min-w-0 truncate px-1.5 text-[11px]">
            Settings
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent
        value="activity"
        className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
      >
        {draft.workflowKind === 'statemachine' ? (
          selectedTransition ? (
            <TransitionPropertyForm
              transition={selectedTransition}
              rootNodeId={draft.rootNodeId}
              allStates={draft.states}
              siblingIndex={selectedTransitionSiblings.index}
              siblingCount={selectedTransitionSiblings.count}
              descriptors={descriptors}
              descriptorsMap={descriptorsMap}
              workflowDefinitionId={draft.definitionId}
              variables={draft.variables}
              workflowInputs={draft.inputs}
              workflowOutputs={draft.outputs}
              expressionDescriptors={expressionDescriptorsQuery.data?.items ?? []}
              commitStrategies={actCommitStrategiesQuery.data?.items ?? []}
              logPersistenceStrategies={logPersistenceQuery.data?.items ?? []}
              readOnly={draft.isReadonly}
              onUpdateTransition={handleUpdateTransition}
              onReorderTransition={handleReorderTransition}
              onDeleteTransition={handleDeleteTransition}
              onSelectState={(stateId) => {
                setSelectedNodeId(stateId);
                setSelectedTransitionId(null);
              }}
            />
          ) : selectedState ? (
            <StatePropertyForm
              state={selectedState}
              isInitial={
                draft.initialState
                  ? selectedState.name === draft.initialState
                  : Boolean(selectedState.isInitial)
              }
              allStates={draft.states}
              outboundTransitions={selectedStateOutboundTransitions}
              descriptors={descriptors}
              descriptorsMap={descriptorsMap}
              workflowDefinitionId={draft.definitionId}
              variables={draft.variables}
              workflowInputs={draft.inputs}
              workflowOutputs={draft.outputs}
              expressionDescriptors={expressionDescriptorsQuery.data?.items ?? []}
              commitStrategies={actCommitStrategiesQuery.data?.items ?? []}
              logPersistenceStrategies={logPersistenceQuery.data?.items ?? []}
              readOnly={draft.isReadonly}
              onRenameState={handleRenameState}
              onUpdateState={handleUpdateState}
              onSetInitial={handleSetInitialState}
              onCloneState={handleCloneNode}
              onDeleteState={handleDeleteState}
              onAddTransition={handleAddTransitionBetweenStates}
              onSelectTransition={handleSelectTransition}
              onReorderTransition={handleReorderTransition}
              onDeleteTransition={handleDeleteTransition}
            />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
              <CircleDot className="mb-2 size-6 text-muted-foreground/70" />
              <p className="text-xs font-medium text-foreground">No state or transition selected</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Click a State node to configure its Entry/Exit activities, or click a Transition pill
                to configure its Trigger, Guard Condition, and Action.
              </p>
            </div>
          )
        ) : selectedActivity ? (
          <ActivityPropertyForm
            activity={selectedActivity}
            descriptor={descriptorsMap.get(selectedActivity.type)}
            workflowDefinitionId={draft.definitionId}
            variables={draft.variables}
            workflowInputs={draft.inputs}
            workflowOutputs={draft.outputs}
            expressionDescriptors={expressionDescriptorsQuery.data?.items ?? []}
            commitStrategies={actCommitStrategiesQuery.data?.items ?? []}
            logPersistenceStrategies={logPersistenceQuery.data?.items ?? []}
            readOnly={draft.isReadonly}
            onChange={updateSelectedActivity}
            onClone={() => handleCloneNode(selectedActivity.id)}
          />
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
            <p className="text-xs font-medium text-foreground">
              {draft.workflowKind === 'sequence' ? 'No step selected' : 'No activity selected'}
            </p>
            <p className="mt-1 text-[11px] text-muted-foreground">
              Click any node or container on the canvas to configure its properties, expression syntax,
              and variable bindings.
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
          allWorkflowActivities={allActivities}
          variableTypes={variableTypesQuery.data?.items ?? []}
          storageDrivers={storageDriversQuery.data?.items ?? []}
          readOnly={draft.isReadonly}
          onChange={handleVariablesChange}
        />
      </TabsContent>

      <TabsContent
        value="io"
        className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden"
      >
        <WorkflowInputOutputPanel
          inputs={draft.inputs}
          outputs={draft.outputs}
          variableTypes={variableTypesQuery.data?.items ?? []}
          storageDrivers={storageDriversQuery.data?.items ?? []}
          readOnly={draft.isReadonly}
          onChangeInputs={(nextInputs) =>
            setDraft((prev) => syncDraftInputRefs(prev, nextInputs, descriptorsMap))
          }
          onChangeOutputs={(nextOutputs) =>
            setDraft((prev) => ({ ...prev, outputs: nextOutputs }))
          }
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

          <Badge
            variant="outline"
            className="gap-1 bg-muted/40 px-2 py-0.5 text-[10px]"
            title={`Root Type: ${kindMeta.rootType}`}
          >
            <KindIcon className="size-3 text-primary" />
            {kindMeta.label}
          </Badge>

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
                              <Badge variant="outline" className="px-1 py-0 text-[9px]">
                                {getWorkflowKindMeta(
                                  item.workflowKind ?? item.draft?.workflowKind ?? 'flowchart',
                                ).shortLabel}
                              </Badge>
                              {isCurrent ? (
                                <Badge variant="info" className="px-1 py-0 text-[9px]">
                                  Open
                                </Badge>
                              ) : null}
                            </div>
                            <p className="truncate font-mono text-[10px] text-muted-foreground">
                              {item.workflowKey === 'new' ? 'New workflow' : item.workflowKey} ·{' '}
                              {item.nodeCount}{' '}
                              {(item.workflowKind ?? item.draft?.workflowKind) === 'statemachine'
                                ? 'states'
                                : 'nodes'}
                            </p>
                          </div>
                        </button>
                        <button
                          type="button"
                          title="Discard local draft"
                          aria-label={`Discard local draft ${item.name}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isCurrent) {
                              setDraft(baselineDraft);
                              void clearCurrentLocalDraft().then(() => {
                                setFitViewTick((t) => t + 1);
                                toast.success('Local draft discarded');
                              });
                              return;
                            }
                            void deleteWorkflowLocalDraft(scope, item.draftKey).then(() => {
                              queryClient.setQueryData(
                                workflowLocalDraftEntryQueryKey(scope, item.draftKey),
                                null,
                              );
                              queryClient.setQueryData<WorkflowLocalDraftRecord[]>(
                                workflowLocalDraftsQueryKey(scope),
                                (prev) =>
                                  prev ? prev.filter((d) => d.draftKey !== item.draftKey) : prev,
                              );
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
            headerSlot={paletteHeaderSlot}
            className="hidden min-w-0 lg:flex"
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

          {/* Mode-specific top floating action bar for Sequence & State Machine */}
          {draft.workflowKind === 'sequence' && !draft.isReadonly ? (
            <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-3">
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-border/80 bg-card/92 px-2.5 py-1.5 shadow-soft backdrop-blur">
                <Badge variant="outline" className="font-mono text-[10px] tabular">
                  {draft.activities.length} {draft.activities.length === 1 ? 'step' : 'steps'}
                </Badge>
                <Button
                  type="button"
                  size="sm"
                  variant={sequenceInsertIndex === 0 ? 'default' : 'outline'}
                  className="h-7 px-2 text-[11px]"
                  onClick={() => handleInsertSequenceAfter(0)}
                >
                  <Plus className="size-3" />
                  Prepend Step
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant={
                    sequenceInsertIndex === draft.activities.length ? 'default' : 'outline'
                  }
                  className="h-7 px-2 text-[11px]"
                  onClick={() => handleInsertSequenceAfter(draft.activities.length)}
                >
                  <Plus className="size-3" />
                  Append Step
                </Button>
                {sequenceInsertIndex !== null ? (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="h-7 px-2 text-[11px] text-primary"
                    onClick={() => setSequenceInsertIndex(null)}
                  >
                    Inserting #{sequenceInsertIndex + 1} <X className="ml-1 size-3" />
                  </Button>
                ) : null}
              </div>
            </div>
          ) : draft.workflowKind === 'statemachine' && !draft.isReadonly ? (
            <div className="pointer-events-none absolute inset-x-0 top-3 z-10 flex justify-center px-3">
              <div className="pointer-events-auto flex flex-wrap items-center gap-1.5 rounded-xl border border-border/80 bg-card/92 px-2.5 py-1.5 shadow-soft backdrop-blur">
                <Badge variant="outline" className="font-mono text-[10px] tabular">
                  {draft.states.length} states · {draft.transitions.length} transitions
                </Badge>
                <Button
                  type="button"
                  size="sm"
                  className="h-7 px-2.5 text-[11px]"
                  onClick={() => handleAddState()}
                >
                  <Plus className="size-3" />
                  Add State
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  className="h-7 px-2.5 text-[11px]"
                  onClick={() => handleAddState({ isFinal: true })}
                >
                  <Flag className="size-3 text-warning" />
                  Final State
                </Button>
              </div>
            </div>
          ) : null}

          <ReactFlow<ElsaStudioNode, ElsaStudioEdge>
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            nodesConnectable={!draft.isReadonly && draft.workflowKind !== 'sequence'}
            onNodeDragStop={(_e, _n, allNodes) => syncPositionsToDraft(allNodes)}
            onConnect={handleConnect}
            onNodesDelete={(deletedNodes) => {
              if (draft.isReadonly) return;
              for (const n of deletedNodes) {
                if (draft.workflowKind === 'statemachine') {
                  handleDeleteState(n.id);
                } else {
                  handleDeleteNode(n.id);
                }
              }
            }}
            onEdgesDelete={(deletedEdges) => {
              if (draft.isReadonly || draft.workflowKind === 'sequence') return;
              for (const e of deletedEdges) {
                if (e.type === 'elsaTransition') {
                  handleDeleteTransition(e.id);
                } else {
                  handleDeleteEdge(e.id);
                }
              }
            }}
            onNodeClick={(_event, node) => {
              const gData = node.type === 'labeledGroup' ? (node.data as ElsaGroupNodeData) : null;
              const targetId = gData?.isSlot && gData.ownerActivityId ? gData.ownerActivityId : node.id;
              setSelectedNodeId(targetId);
              setSelectedTransitionId(null);
              setInspectorTab('activity');
            }}
            onEdgeClick={(_event, edge) => {
              if (edge.type === 'elsaTransition') {
                handleSelectTransition(edge.id);
              }
            }}
            onPaneClick={() => {
              setSelectedNodeId(null);
              setSelectedTransitionId(null);
            }}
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
            {draft.workflowKind === 'statemachine'
              ? `Drag from a state's right handle to create a transition · Click transition pills to configure triggers & guards · ${draft.states.length} states · ${draft.transitions.length} transitions`
              : draft.workflowKind === 'sequence'
                ? `Top-to-bottom sequential pipeline · Use ↑/↓ or + to reorder & insert steps · ${draft.activities.length} steps`
                : `Drag activities onto canvas or inside containers · Ctrl+D clones selected · ${allActivities.length} nodes · ${edges.length} edges`}
          </div>
        </div>

        {/* Right: 3-Tab Studio Inspector (Desktop) */}
        {studioRightPanelOpen ? (
          <aside className="hidden h-full min-h-0 min-w-0 flex-col overflow-hidden border-l border-border bg-card lg:flex">
            {renderInspectorTabs()}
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
            headerSlot={paletteHeaderSlot}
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
          {renderInspectorTabs('pt-4')}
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
                  {serverConflict.serverDraft.workflowKind === 'statemachine'
                    ? `${serverConflict.serverDraft.states.length} states`
                    : `${collectAllWorkflowActivities(serverConflict.serverDraft, descriptorsMap).length} nodes`}{' '}
                  · {serverConflict.serverDraft.isPublished ? 'Published' : 'Draft'}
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

      {/* Direct-URL Create New Workflow Modal */}
      <CreateWorkflowDialog
        open={newWorkflowPromptOpen}
        defaultKind={parsedRequestedKind}
        onOpenChange={(open) => {
          setNewWorkflowPromptOpen(open);
          if (!open && isNew && !isDirty && draft.name === 'Untitled Workflow') {
            skipBlockerRef.current = true;
            void navigate({
              to: '/$moduleId/$menuId',
              params: { moduleId: 'workflows', menuId: 'definitions' },
              replace: true,
            });
          }
        }}
        onConfirm={handleDirectNewWorkflowConfirm}
      />

      {/* JSON Schema Modal */}
      <Dialog open={jsonModalOpen} onOpenChange={setJsonModalOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Elsa v3 Workflow Definition JSON</DialogTitle>
            <DialogDescription>
              Inspect or paste an Elsa Flowchart, Sequence, or State Machine model.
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
        inputs={draft.inputs}
        outputs={draft.outputs}
        defaultVersionOptions={draft.isPublished ? 'Published' : 'Latest'}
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
      <WorkflowStudioCanvasInner
        workflowId={workflowId}
        requestedVersion={search.version}
        requestedKind={search.kind}
      />
    </ReactFlowProvider>
  );
}
