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
  useNodesState,
  useReactFlow,
  type Connection,
  type Edge,
  type Node,
} from '@xyflow/react';
import {
  ArrowLeft,
  CheckCircle2,
  Code2,
  Download,
  LayoutGrid,
  PanelLeft,
  PanelRight,
  Play,
  Rocket,
  Save,
  Undo2,
  Upload,
} from 'lucide-react';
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
import { Input } from '@/core/components/ui/input';
import { Sheet, SheetContent, SheetHeader, SheetTitle } from '@/core/components/ui/sheet';
import { Skeleton } from '@/core/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import { Textarea } from '@/core/components/ui/textarea';
import { useAutoDraftForm } from '@/core/hooks/use-auto-draft-form';
import type { WorkspacePageProps } from '@/core/registries/page-registry';
import {
  activationStrategiesQueryOptions,
  activityCommitStrategiesQueryOptions,
  activityDescriptorsQueryOptions,
  definitionLabelsQueryOptions,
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
  workflowDefinitionVersionsQueryOptions,
  workflowLabelsListQueryOptions,
} from '@/modules/workflows/api/elsa-api';
import { ACTIVITY_DRAG_MIME, ActivityPalette } from '@/modules/workflows/components/activity-palette';
import { ActivityPropertyForm } from '@/modules/workflows/components/activity-property-form';
import { ElsaActivityNode } from '@/modules/workflows/components/elsa-activity-node';
import { ElsaConnectionEdge } from '@/modules/workflows/components/elsa-connection-edge';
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
  ElsaFlowNodeData,
  LinkedWorkflowDefinitionModel,
  WorkflowStudioDraftState,
} from '@/modules/workflows/types/elsa.types';
import {
  buildSaveWorkflowRequest,
  computeTopologicalPositions,
  createActivityFromDescriptor,
  createEmptyDraftState,
  draftStateToReactFlow,
  modelToDraftState,
} from '@/modules/workflows/utils/flowchart-mapper';

const NODE_TYPES = { elsaActivity: ElsaActivityNode };
const EDGE_TYPES = { elsaConnection: ElsaConnectionEdge };

function WorkflowStudioCanvasInner({
  workflowId,
}: {
  workflowId: string;
}) {
  const navigate = useNavigate();
  const scope = useWorkflowScope();
  const invalidate = useWorkflowInvalidate();
  const reactFlow = useReactFlow();
  const isNew = workflowId === 'new';

  const [draft, setDraft] = useState<WorkflowStudioDraftState>(() =>
    createEmptyDraftState(workflowId),
  );
  const [baselineDraft, setBaselineDraft] = useState<WorkflowStudioDraftState>(() =>
    createEmptyDraftState(workflowId),
  );
  const [nodes, setNodes, onNodesChange] = useNodesState<Node<ElsaFlowNodeData>>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge<ElsaFlowEdgeData>>([]);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [inspectorTab, setInspectorTab] = useState<'activity' | 'variables' | 'settings'>('activity');
  const [mobilePaletteOpen, setMobilePaletteOpen] = useState(false);
  const [mobileInspectorOpen, setMobileInspectorOpen] = useState(false);
  const [jsonModalOpen, setJsonModalOpen] = useState(false);
  const [jsonEditorText, setJsonEditorText] = useState('');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [executeOpen, setExecuteOpen] = useState(false);

  const hydratedServerKeyRef = useRef<string | null>(null);
  const restoredDraftRef = useRef(false);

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

  // Definition Queries
  const definitionQuery = useQuery({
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

  const defVersionId = definitionQuery.data?.id ?? '';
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

  // IndexedDB Draft Persistence
  const handleRestoreDraft = useCallback((saved: WorkflowStudioDraftState) => {
    restoredDraftRef.current = true;
    setDraft(saved);
    toast.info('Studio draft restored', {
      description: 'Unsaved flowchart changes were restored from IndexedDB.',
    });
  }, []);

  const autoDraft = useAutoDraftForm<WorkflowStudioDraftState>({
    draftKey: `workflow-studio:${workflowId}`,
    values: draft,
    initialValues: baselineDraft,
    onRestore: handleRestoreDraft,
    enabled: isNew || Boolean(definitionQuery.data),
    debounceMs: 450,
  });

  // Reset hydration tracking when workflowId changes
  useEffect(() => {
    hydratedServerKeyRef.current = null;
    restoredDraftRef.current = false;
    setSelectedNodeId(null);
    if (isNew) {
      const fresh = createEmptyDraftState('new');
      setBaselineDraft(fresh);
      setDraft(fresh);
    }
  }, [workflowId, isNew]);

  // Hydrate from server once definition resolves (unless an IndexedDB draft was restored)
  useEffect(() => {
    if (isNew || !definitionQuery.data) return;
    const serverKey = `${scope.tenantId ?? 'none'}:${definitionQuery.data.definitionId}:${definitionQuery.data.id}`;
    if (hydratedServerKeyRef.current === serverKey) return;
    hydratedServerKeyRef.current = serverKey;

    const labelIds = (defLabelsQuery.data ?? []).map((l) => l.id);
    const serverDraft = modelToDraftState(definitionQuery.data, labelIds);
    setBaselineDraft(serverDraft);

    if (!restoredDraftRef.current && autoDraft.status !== 'restored') {
      setDraft(serverDraft);
    }
  }, [isNew, definitionQuery.data, defLabelsQuery.data, scope.tenantId, autoDraft.status]);

  // Delete handlers passed into custom React Flow nodes/edges
  const handleDeleteNode = useCallback((nodeId: string) => {
    setDraft((prev) => ({
      ...prev,
      activities: prev.activities.filter((a) => a.id !== nodeId),
      connections: prev.connections.filter(
        (c) => c.source.activity !== nodeId && c.target.activity !== nodeId,
      ),
    }));
    setSelectedNodeId((prev) => (prev === nodeId ? null : prev));
  }, []);

  const handleDeleteEdge = useCallback((edgeId: string) => {
    setEdges((prevEdges) => {
      const targetEdge = prevEdges.find((e) => e.id === edgeId);
      if (targetEdge) {
        setDraft((prev) => ({
          ...prev,
          connections: prev.connections.filter(
            (c) =>
              !(
                c.source.activity === targetEdge.source &&
                (c.source.port || 'Done') === (targetEdge.sourceHandle || 'Done') &&
                c.target.activity === targetEdge.target &&
                (c.target.port || 'In') === (targetEdge.targetHandle || 'In')
              ),
          ),
        }));
      }
      return prevEdges.filter((e) => e.id !== edgeId);
    });
  }, [setEdges]);

  // Sync draft + descriptors -> React Flow nodes & edges (preserving live dragged positions)
  useEffect(() => {
    const { nodes: mappedNodes, edges: mappedEdges } = draftStateToReactFlow(draft, descriptorsMap, {
      readOnly: draft.isReadonly,
      onDeleteNode: handleDeleteNode,
      onDeleteEdge: handleDeleteEdge,
    });

    setNodes((prevNodes) => {
      const prevPos = new Map(prevNodes.map((n) => [n.id, n.position]));
      const prevSelected = new Map(prevNodes.map((n) => [n.id, n.selected]));
      return mappedNodes.map((n) => ({
        ...n,
        position: prevPos.get(n.id) ?? n.position,
        selected: selectedNodeId ? n.id === selectedNodeId : Boolean(prevSelected.get(n.id)),
      }));
    });
    setEdges(mappedEdges);
  }, [draft, descriptorsMap, selectedNodeId, handleDeleteNode, handleDeleteEdge, setNodes, setEdges]);

  const syncPositionsToDraft = useCallback(
    (nextNodes: Node<ElsaFlowNodeData>[]) => {
      const posMap = new Map(nextNodes.map((n) => [n.id, n.position]));
      setDraft((prev) => ({
        ...prev,
        activities: prev.activities.map((act) => {
          const p = posMap.get(act.id);
          if (!p) return act;
          return {
            ...act,
            metadata: {
              ...act.metadata,
              designer: {
                ...act.metadata?.designer,
                position: { x: Math.round(p.x), y: Math.round(p.y) },
              },
            },
          };
        }),
      }));
    },
    [],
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

      setDraft((prev) => {
        const exists = prev.connections.some(
          (c) =>
            c.source.activity === newConn.source.activity &&
            (c.source.port || 'Done') === sourcePort &&
            c.target.activity === newConn.target.activity &&
            (c.target.port || 'In') === targetPort,
        );
        if (exists) return prev;
        return { ...prev, connections: [...prev.connections, newConn] };
      });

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
    [draft.isReadonly, handleDeleteEdge, setEdges],
  );

  const addActivityAtPosition = useCallback(
    (descriptor: ActivityDescriptor, position: { x: number; y: number }) => {
      if (draft.isReadonly) return;
      const flowchartNodeId = `${draft.definitionId}:flowchart`;
      const newActivity = createActivityFromDescriptor(
        descriptor,
        flowchartNodeId,
        position,
        draft.activities,
      );
      setDraft((prev) => ({
        ...prev,
        activities: [...prev.activities, newActivity],
      }));
      setSelectedNodeId(newActivity.id);
      setInspectorTab('activity');
    },
    [draft.isReadonly, draft.definitionId, draft.activities],
  );

  const handleAddFromPalette = useCallback(
    (descriptor: ActivityDescriptor) => {
      const offset = draft.activities.length * 36;
      const center = reactFlow.screenToFlowPosition({
        x: window.innerWidth * 0.45 + (offset % 120),
        y: window.innerHeight * 0.4 + (offset % 120),
      });
      addActivityAtPosition(descriptor, center);
      setMobilePaletteOpen(false);
    },
    [addActivityAtPosition, draft.activities.length, reactFlow],
  );

  const handleDropOnCanvas = useCallback(
    (event: DragEvent<HTMLDivElement>) => {
      event.preventDefault();
      const typeName = event.dataTransfer.getData(ACTIVITY_DRAG_MIME);
      if (!typeName) return;
      const descriptor = descriptorsMap.get(typeName);
      if (!descriptor) return;
      const position = reactFlow.screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });
      addActivityAtPosition(descriptor, position);
    },
    [addActivityAtPosition, descriptorsMap, reactFlow],
  );

  const handleAutoLayout = useCallback(() => {
    const positions = computeTopologicalPositions(draft.activities, draft.connections);
    setDraft((prev) => ({
      ...prev,
      activities: prev.activities.map((act) => {
        const pos = positions.get(act.id);
        if (!pos) return act;
        return {
          ...act,
          metadata: {
            ...act.metadata,
            designer: { ...act.metadata?.designer, position: pos },
          },
        };
      }),
    }));
    setNodes((prev) =>
      prev.map((n) => ({
        ...n,
        position: positions.get(n.id) ?? n.position,
      })),
    );
    window.setTimeout(() => void reactFlow.fitView({ padding: 0.2 }), 50);
  }, [draft.activities, draft.connections, reactFlow, setNodes]);

  const updateSelectedActivity = useCallback((nextActivity: ElsaFlowchartActivity) => {
    setDraft((prev) => ({
      ...prev,
      activities: prev.activities.map((a) => (a.id === nextActivity.id ? nextActivity : a)),
    }));
  }, []);

  // Save / Publish / Retract / Revert Mutations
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
      if (updated) {
        const nextState = modelToDraftState(updated, draft.labelIds);
        setBaselineDraft(nextState);
        setDraft(nextState);
      }
      void invalidate('/api/v1/elsa/workflow-definitions');
      toast.success('Reverted to selected version');
    },
    onError: (err) => toast.error('Revert failed', { description: err.message }),
  });

  const handleSave = (publish: boolean) => {
    if (!draft.name.trim()) {
      toast.error('Workflow name is required');
      setInspectorTab('settings');
      return;
    }
    const payload = buildSaveWorkflowRequest(draft, nodes, edges, publish);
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

  const selectedActivity = useMemo(
    () => draft.activities.find((a) => a.id === selectedNodeId) ?? null,
    [draft.activities, selectedNodeId],
  );

  if (!isNew && definitionQuery.isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-14 w-full rounded-xl" />
        <Skeleton className="h-[620px] w-full rounded-xl" />
      </div>
    );
  }

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] min-h-[560px] flex-col overflow-hidden bg-background">
      {/* Top Studio Header Bar */}
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-card px-3 py-2">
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
            className="h-8 w-44 border-transparent bg-transparent px-2 text-sm font-semibold hover:border-border focus:border-ring sm:w-64"
          />

          <Badge variant="outline" className="font-mono text-[10px] tabular">
            v{draft.version}
          </Badge>
          <Badge variant={draft.isPublished ? 'success' : 'warning'} className="text-[10px]">
            {draft.isPublished ? 'Published' : 'Draft'}
          </Badge>
          {autoDraft.status === 'saved' || autoDraft.status === 'restored' ? (
            <span className="hidden items-center gap-1 text-[10px] text-success md:inline-flex">
              <CheckCircle2 className="size-3" />
              Draft saved
            </span>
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
            {draft.isPublished && !isNew ? (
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
              Save Draft
            </Button>

            <Button
              size="sm"
              disabled={saveMut.isPending || draft.isReadonly}
              onClick={() => handleSave(true)}
            >
              <Rocket className="size-3.5" />
              Publish
            </Button>
          </Can>
        </div>
      </header>

      {/* 3-Pane Studio Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-[280px_1fr_340px]">
        {/* Left: Activity Palette (Desktop) */}
        <ActivityPalette
          descriptors={descriptors}
          isLoading={descriptorsQuery.isLoading}
          onAddActivity={handleAddFromPalette}
          className="hidden lg:flex"
        />

        {/* Center: React Flow Canvas */}
        <div
          className="relative min-h-[360px] flex-1"
          onDragOver={(e) => {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'copy';
          }}
          onDrop={handleDropOnCanvas}
        >
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={NODE_TYPES}
            edgeTypes={EDGE_TYPES}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeDragStop={(_e, _n, allNodes) => syncPositionsToDraft(allNodes)}
            onConnect={handleConnect}
            onNodeClick={(_event, node) => {
              setSelectedNodeId(node.id);
              setInspectorTab('activity');
            }}
            onPaneClick={() => setSelectedNodeId(null)}
            fitView
            deleteKeyCode={draft.isReadonly ? null : ['Backspace', 'Delete']}
            proOptions={{ hideAttribution: true }}
          >
            <Background gap={18} size={1} />
            <Controls />
            <MiniMap pannable zoomable />
          </ReactFlow>

          <div className="pointer-events-none absolute bottom-3 left-14 hidden rounded-lg border border-border/70 bg-card/85 px-2.5 py-1 text-[10px] text-muted-foreground backdrop-blur sm:block">
            Drag activities from the palette or click + · Connect ports to route flow ·{' '}
            {draft.activities.length} nodes · {draft.connections.length} edges
          </div>
        </div>

        {/* Right: 3-Tab Studio Inspector (Desktop) */}
        <aside className="hidden h-full flex-col border-l border-border bg-card lg:flex">
          <Tabs
            value={inspectorTab}
            onValueChange={(v) => setInspectorTab(v as typeof inspectorTab)}
            className="flex h-full flex-col"
          >
            <div className="border-b border-border/70 px-3 pt-2.5 pb-2">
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

            <TabsContent value="activity" className="mt-0 flex min-h-0 flex-1 flex-col">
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
                />
              ) : (
                <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
                  <p className="text-xs font-medium text-foreground">No activity selected</p>
                  <p className="mt-1 text-[11px] text-muted-foreground">
                    Click any node on the canvas to configure its properties, expression syntax, and
                    variable bindings.
                  </p>
                </div>
              )}
            </TabsContent>

            <TabsContent value="variables" className="mt-0 flex min-h-0 flex-1 flex-col">
              <WorkflowVariablesPanel
                variables={draft.variables}
                activities={draft.activities}
                variableTypes={variableTypesQuery.data?.items ?? []}
                storageDrivers={storageDriversQuery.data?.items ?? []}
                readOnly={draft.isReadonly}
                onChange={(nextVariables) =>
                  setDraft((prev) => ({ ...prev, variables: nextVariables }))
                }
              />
            </TabsContent>

            <TabsContent value="settings" className="mt-0 flex min-h-0 flex-1 flex-col">
              <WorkflowSettingsPanel
                draft={draft}
                activationStrategies={activationStrategiesQuery.data?.items ?? []}
                incidentStrategies={incidentStrategiesQuery.data?.items ?? []}
                commitStrategies={wfCommitStrategiesQuery.data?.items ?? []}
                allLabels={labelsListQuery.data?.items ?? []}
                versions={versionsQuery.data?.items ?? []}
                readOnly={draft.isReadonly}
                onUpdateDraft={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
                onRevertVersion={(version) =>
                  revertMut.mutate({ definitionId: draft.definitionId, version })
                }
                isReverting={revertMut.isPending}
              />
            </TabsContent>
          </Tabs>
        </aside>
      </div>

      {/* Mobile Palette Sheet */}
      <Sheet open={mobilePaletteOpen} onOpenChange={setMobilePaletteOpen}>
        <SheetContent side="left" className="w-[88vw] max-w-sm p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Activity Palette</SheetTitle>
          </SheetHeader>
          <ActivityPalette
            descriptors={descriptors}
            isLoading={descriptorsQuery.isLoading}
            onAddActivity={handleAddFromPalette}
          />
        </SheetContent>
      </Sheet>

      {/* Mobile Inspector Sheet */}
      <Sheet open={mobileInspectorOpen} onOpenChange={setMobileInspectorOpen}>
        <SheetContent side="right" className="w-[92vw] max-w-md p-0">
          <SheetHeader className="sr-only">
            <SheetTitle>Studio Inspector</SheetTitle>
          </SheetHeader>
          <Tabs
            value={inspectorTab}
            onValueChange={(v) => setInspectorTab(v as typeof inspectorTab)}
            className="flex h-full flex-col pt-4"
          >
            <div className="border-b border-border/70 px-3 pb-2">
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
            <TabsContent value="activity" className="mt-0 flex min-h-0 flex-1 flex-col">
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
                />
              ) : (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  Select a node on the canvas to configure it.
                </div>
              )}
            </TabsContent>
            <TabsContent value="variables" className="mt-0 flex min-h-0 flex-1 flex-col">
              <WorkflowVariablesPanel
                variables={draft.variables}
                activities={draft.activities}
                variableTypes={variableTypesQuery.data?.items ?? []}
                storageDrivers={storageDriversQuery.data?.items ?? []}
                readOnly={draft.isReadonly}
                onChange={(nextVariables) =>
                  setDraft((prev) => ({ ...prev, variables: nextVariables }))
                }
              />
            </TabsContent>
            <TabsContent value="settings" className="mt-0 flex min-h-0 flex-1 flex-col">
              <WorkflowSettingsPanel
                draft={draft}
                activationStrategies={activationStrategiesQuery.data?.items ?? []}
                incidentStrategies={incidentStrategiesQuery.data?.items ?? []}
                commitStrategies={wfCommitStrategiesQuery.data?.items ?? []}
                allLabels={labelsListQuery.data?.items ?? []}
                versions={versionsQuery.data?.items ?? []}
                readOnly={draft.isReadonly}
                onUpdateDraft={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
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
              Inspect or modify the serialized Elsa Flowchart model directly.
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
    </div>
  );
}

export default function WorkflowEditorPage({ routeParams }: WorkspacePageProps) {
  const workflowId = routeParams?.workflowId || 'new';

  return (
    <ReactFlowProvider>
      <WorkflowStudioCanvasInner workflowId={workflowId} />
    </ReactFlowProvider>
  );
}
