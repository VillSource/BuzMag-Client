import { useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Can } from '@casl/react';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  Background,
  Controls,
  MiniMap,
  ReactFlow,
  ReactFlowProvider,
} from '@xyflow/react';
import {
  AlertTriangle,
  Bookmark as BookmarkIcon,
  CheckCircle2,
  Clock,
  ExternalLink,
  History,
  Play,
  RefreshCw,
  Square,
  Variable as VariableIcon,
  XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Skeleton } from '@/core/components/ui/skeleton';
import { StatusPill } from '@/core/components/ui/page-kit';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { formatDate, formatTime } from '@/core/utils/format';
import {
  activityDescriptorsQueryOptions,
  activityExecutionsListQueryOptions,
  activityExecutionSummariesQueryOptions,
  cancelWorkflowInstanceMutationOptions,
  resumeBookmarkMutationOptions,
  updateWorkflowInstanceVariablesMutationOptions,
  workflowDefinitionByDefinitionIdQueryOptions,
  workflowDefinitionByIdQueryOptions,
  workflowInstanceDetailQueryOptions,
  workflowInstanceJournalQueryOptions,
  workflowInstanceVariablesQueryOptions,
} from '@/modules/workflows/api/elsa-api';
import { ElsaActivityNode } from '@/modules/workflows/components/elsa-activity-node';
import { ElsaConnectionEdge } from '@/modules/workflows/components/elsa-connection-edge';
import { ElsaSequenceStepNode } from '@/modules/workflows/components/elsa-sequence-step-node';
import { ElsaStateNode } from '@/modules/workflows/components/elsa-state-node';
import { ElsaTransitionEdge } from '@/modules/workflows/components/elsa-transition-edge';
import { LabeledGroupNode } from '@/modules/workflows/components/labeled-group-node';
import {
  scopedWorkflowQueryOptions,
  useWorkflowInvalidate,
  useWorkflowScope,
} from '@/modules/workflows/hooks/use-workflow-module-state';
import type { ActivityDescriptor, NodeExecutionTelemetry } from '@/modules/workflows/types/elsa.types';
import {
  buildNodeTelemetryMap,
  computeDurationBetween,
  draftStateToReactFlow,
  flattenActivities,
  formatDurationMs,
  modelToDraftState,
  type ElsaStudioEdge,
  type ElsaStudioNode,
} from '@/modules/workflows/utils/flowchart-mapper';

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

interface InstanceExecutionViewerProps {
  instanceId: string;
  onClose?: () => void;
}

export function InstanceExecutionViewer({ instanceId, onClose }: InstanceExecutionViewerProps) {
  const navigate = useNavigate();
  const scope = useWorkflowScope();
  const invalidate = useWorkflowInvalidate();
  const language = useShellConfigStore((state) => state.language);

  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'node' | 'journal' | 'variables' | 'incidents'>('node');
  const [editingVarId, setEditingVarId] = useState<string | null>(null);
  const [editingVarValue, setEditingVarValue] = useState('');

  const instanceQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, workflowInstanceDetailQueryOptions(instanceId)),
    enabled: Boolean(instanceId),
  });

  const instance = instanceQuery.data;
  const defVersionId = instance?.definitionVersionId ?? '';
  const defId = instance?.definitionId ?? '';

  const defByVersionQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, workflowDefinitionByIdQueryOptions(defVersionId)),
    enabled: Boolean(defVersionId),
  });

  const defByDefIdQuery = useQuery({
    ...scopedWorkflowQueryOptions(
      scope,
      workflowDefinitionByDefinitionIdQueryOptions(defId, 'Latest'),
    ),
    enabled: Boolean(defId) && defByVersionQuery.isError,
  });

  const definitionModel = defByVersionQuery.data ?? defByDefIdQuery.data;

  const descriptorsQuery = useQuery(
    scopedWorkflowQueryOptions(scope, activityDescriptorsQueryOptions()),
  );

  const summariesQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, activityExecutionSummariesQueryOptions(instanceId)),
    enabled: Boolean(instanceId),
  });

  const executionsQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, activityExecutionsListQueryOptions(instanceId)),
    enabled: Boolean(instanceId),
  });

  const journalQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, workflowInstanceJournalQueryOptions(instanceId, 0, 200)),
    enabled: Boolean(instanceId),
  });

  const variablesQuery = useQuery({
    ...scopedWorkflowQueryOptions(scope, workflowInstanceVariablesQueryOptions(instanceId)),
    enabled: Boolean(instanceId),
  });

  const cancelMut = useMutation({
    ...cancelWorkflowInstanceMutationOptions(),
    onSuccess: () => {
      toast.success('Workflow instance cancelled');
      void invalidate('/api/v1/elsa/workflow-instances');
    },
    onError: (err) => toast.error('Failed to cancel', { description: err.message }),
  });

  const resumeBookmarkMut = useMutation({
    ...resumeBookmarkMutationOptions(),
    onSuccess: () => {
      toast.success('Bookmark resumed');
      void invalidate('/api/v1/elsa');
    },
    onError: (err) => toast.error('Failed to resume bookmark', { description: err.message }),
  });

  const updateVarMut = useMutation({
    ...updateWorkflowInstanceVariablesMutationOptions(),
    onSuccess: () => {
      toast.success('Instance variable updated');
      setEditingVarId(null);
      void invalidate('/api/v1/elsa/workflow-instances');
    },
    onError: (err) => toast.error('Failed to update variable', { description: err.message }),
  });

  const descriptorsMap = useMemo(() => {
    const map = new Map<string, ActivityDescriptor>();
    for (const d of descriptorsQuery.data?.items ?? []) {
      if (d.typeName) map.set(d.typeName, d);
    }
    return map;
  }, [descriptorsQuery.data]);

  const draft = useMemo(
    () => (definitionModel ? modelToDraftState(definitionModel) : null),
    [definitionModel],
  );

  const telemetryMap = useMemo(() => {
    if (!draft) return new Map<string, NodeExecutionTelemetry>();
    return buildNodeTelemetryMap(
      draft.activities,
      summariesQuery.data?.items ?? [],
      executionsQuery.data?.items ?? [],
      journalQuery.data?.items ?? [],
      draft.states,
      draft.transitions,
    );
  }, [draft, summariesQuery.data, executionsQuery.data, journalQuery.data]);

  const flowGraph = useMemo(() => {
    if (!draft) return { nodes: [] as ElsaStudioNode[], edges: [] as ElsaStudioEdge[] };
    return draftStateToReactFlow(draft, descriptorsMap, {
      readOnly: true,
      telemetryMap,
    });
  }, [draft, descriptorsMap, telemetryMap]);

  const selectedTelemetry = useMemo(() => {
    if (!selectedActivityId) {
      // Pick first faulted or running or last executed node automatically
      const all = [...telemetryMap.values()];
      return (
        all.find((t) => t.status === 'Faulted') ??
        all.find((t) => t.status === 'Running') ??
        all[all.length - 1] ??
        null
      );
    }
    return telemetryMap.get(selectedActivityId) ?? null;
  }, [selectedActivityId, telemetryMap]);

  const selectableNodes = useMemo(() => {
    if (!draft) return [] as Array<{ id: string; title: string; type: string }>;
    if (draft.workflowKind === 'statemachine') {
      return draft.states.map((st) => ({
        id: st.id,
        title: st.metadata?.displayText || st.name,
        type: st.type,
      }));
    }
    return flattenActivities(draft.activities, descriptorsMap).map((act) => ({
      id: act.id,
      title: act.name || act.metadata?.displayText || act.type.split('.').pop() || act.type,
      type: act.type,
    }));
  }, [draft, descriptorsMap]);

  const selectedNodeInfo = useMemo(() => {
    const targetId = selectedActivityId ?? selectedTelemetry?.activityId;
    return selectableNodes.find((n) => n.id === targetId) ?? null;
  }, [selectableNodes, selectedActivityId, selectedTelemetry]);

  const totalDurationMs = computeDurationBetween(instance?.createdAt, instance?.finishedAt);
  const incidents = instance?.workflowState?.incidents ?? [];
  const bookmarks = instance?.workflowState?.bookmarks ?? [];
  const workflowInputs = (instance?.workflowState?.input ?? {}) as Record<string, unknown>;
  const workflowOutputs = (instance?.workflowState?.output ?? {}) as Record<string, unknown>;
  const hasWorkflowInputs = Object.keys(workflowInputs).length > 0;
  const hasWorkflowOutputs = Object.keys(workflowOutputs).length > 0;
  const journalItems = journalQuery.data?.items ?? [];
  const resolvedVariables = variablesQuery.data?.items ?? [];

  const handleRefreshAll = () => {
    void instanceQuery.refetch();
    void summariesQuery.refetch();
    void executionsQuery.refetch();
    void journalQuery.refetch();
    void variablesQuery.refetch();
  };

  if (instanceQuery.isLoading) {
    return (
      <div className="space-y-4 p-4">
        <Skeleton className="h-16 w-full rounded-xl" />
        <Skeleton className="h-[480px] w-full rounded-xl" />
      </div>
    );
  }

  if (!instance) {
    return (
      <div className="p-6 text-center text-sm text-muted-foreground">
        Workflow instance <span className="font-mono">{instanceId}</span> could not be loaded.
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-[640px] min-w-0 flex-col gap-3">
      {/* Instance Summary Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/80 bg-card p-3.5 shadow-soft">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <h2 className="min-w-0 max-w-full break-words text-base font-semibold text-foreground">
              {instance.name || definitionModel?.name || instance.definitionId}
            </h2>
            <StatusPill status={instance.subStatus ?? instance.status ?? 'Running'} />
            <Badge variant="outline" className="shrink-0 font-mono text-[10px] tabular">
              v{instance.version ?? 1}
            </Badge>
            {instance.correlationId ? (
              <Badge
                variant="info"
                title={instance.correlationId}
                className="max-w-full truncate font-mono text-[10px]"
              >
                corr: {instance.correlationId}
              </Badge>
            ) : null}
          </div>
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-muted-foreground tabular">
            <span className="break-all font-mono">{instance.id}</span>
            <span>
              Started: {instance.createdAt ? `${formatDate(instance.createdAt, language)} ${formatTime(instance.createdAt, language)}` : '—'}
            </span>
            <span>
              Duration: <strong className="text-foreground">{formatDurationMs(totalDurationMs)}</strong>
            </span>
            {incidents.length > 0 ? (
              <span className="inline-flex items-center gap-1 font-medium text-destructive">
                <AlertTriangle className="size-3" />
                {incidents.length} incident(s)
              </span>
            ) : null}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <Button size="sm" variant="outline" onClick={handleRefreshAll}>
            <RefreshCw className="size-3.5" />
            Refresh
          </Button>
          {instance.definitionId ? (
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                onClose?.();
                void navigate({
                  to: '/workflows/defindation/$workflowId/edit',
                  params: { workflowId: instance.definitionId ?? '' },
                });
              }}
            >
              <ExternalLink className="size-3.5" />
              Open Definition
            </Button>
          ) : null}
          <Can I="update" a="Workflow">
            {instance.status === 'Running' ? (
              <Button
                size="sm"
                variant="destructive"
                disabled={cancelMut.isPending}
                onClick={() => cancelMut.mutate(instanceId)}
              >
                <Square className="size-3.5" />
                Cancel Run
              </Button>
            ) : null}
          </Can>
        </div>
      </div>

      {/* Main Split: Execution Graph + Telemetry Inspector */}
      <div className="grid min-h-0 min-w-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[1.35fr_1fr]">
        {/* Left: Read-Only React Flow Canvas with Live Node Status & Timing */}
        <div className="relative min-h-[380px] min-w-0 overflow-hidden rounded-xl border border-border/80 bg-card shadow-soft lg:min-h-[540px]">
          <ReactFlowProvider>
            <ReactFlow<ElsaStudioNode, ElsaStudioEdge>
              nodes={flowGraph.nodes}
              edges={flowGraph.edges}
              nodeTypes={NODE_TYPES}
              edgeTypes={EDGE_TYPES}
              minZoom={0.15}
              maxZoom={2}
              fitView
              fitViewOptions={{ padding: 0.14 }}
              nodesDraggable={false}
              nodesConnectable={false}
              elementsSelectable
              elevateNodesOnSelect={false}
              onNodeClick={(_event, node) => {
                setSelectedActivityId(node.id);
                setActiveTab('node');
              }}
              proOptions={{ hideAttribution: true }}
            >
              <Background gap={18} size={1} />
              <Controls showInteractive={false} />
              <MiniMap pannable zoomable />
            </ReactFlow>
          </ReactFlowProvider>

          <div className="pointer-events-none absolute left-3 top-3 flex flex-wrap gap-1.5">
            <Badge variant="outline" className="bg-card/90 text-[10px] backdrop-blur">
              Click any node to inspect status, inputs, outputs &amp; duration
            </Badge>
          </div>
        </div>

        {/* Right: 4-Tab Execution Telemetry */}
        <div className="flex min-h-[420px] min-w-0 flex-col overflow-hidden rounded-xl border border-border/80 bg-card shadow-soft">
          <Tabs
            value={activeTab}
            onValueChange={(v) => setActiveTab(v as typeof activeTab)}
            className="flex h-full min-h-0 flex-col overflow-hidden"
          >
            <div className="shrink-0 border-b border-border/70 px-3 pt-2.5 pb-2">
              <TabsList className="grid w-full grid-cols-4">
                <TabsTrigger value="node" className="text-[11px]">
                  Node
                </TabsTrigger>
                <TabsTrigger value="journal" className="text-[11px]">
                  Journal ({journalItems.length})
                </TabsTrigger>
                <TabsTrigger value="variables" className="text-[11px]">
                  Vars ({resolvedVariables.length})
                </TabsTrigger>
                <TabsTrigger value="incidents" className="text-[11px]">
                  Alerts ({incidents.length + bookmarks.length})
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="node" className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden">
              <ScrollArea className="min-h-0 min-w-0 flex-1 [&>[data-radix-scroll-area-viewport]>div]:!block">
                <div className="min-w-0 space-y-3 p-3">
                  {/* Quick Node Selector List (great for mobile & unreached nodes) */}
                  {selectableNodes.length > 0 ? (
                    <div className="flex flex-wrap gap-1">
                      {selectableNodes.map((nodeItem) => {
                        const t = telemetryMap.get(nodeItem.id);
                        const isSelected = (selectedNodeInfo?.id ?? '') === nodeItem.id;
                        return (
                          <button
                            key={nodeItem.id}
                            type="button"
                            onClick={() => setSelectedActivityId(nodeItem.id)}
                            className={`inline-flex max-w-full items-center gap-1 rounded-md border px-2 py-1 text-[10px] font-medium transition-colors ${
                              isSelected
                                ? 'border-primary bg-primary/12 text-primary'
                                : 'border-border bg-background/70 text-muted-foreground hover:text-foreground'
                            }`}
                          >
                            {t?.status === 'Completed' ? (
                              <CheckCircle2 className="size-2.5 shrink-0 text-success" />
                            ) : t?.status === 'Faulted' ? (
                              <XCircle className="size-2.5 shrink-0 text-destructive" />
                            ) : (
                              <Clock className="size-2.5 shrink-0" />
                            )}
                            <span className="truncate">{nodeItem.title}</span>
                          </button>
                        );
                      })}
                    </div>
                  ) : null}

                  {selectedNodeInfo ? (
                    <div className="min-w-0 space-y-3">
                      <div className="rounded-xl border border-border/80 bg-background/60 p-3">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p className="break-words text-xs font-semibold text-foreground">
                              {selectedNodeInfo.title}
                            </p>
                            <p className="break-all font-mono text-[10px] text-muted-foreground">
                              {selectedNodeInfo.type} · id: {selectedNodeInfo.id}
                            </p>
                          </div>
                          <div className="shrink-0">
                            <StatusPill status={selectedTelemetry?.status ?? 'Pending'} />
                          </div>
                        </div>

                        <div className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
                          <div className="rounded-lg bg-muted/40 p-2">
                            <p className="text-[10px] text-muted-foreground">Started At</p>
                            <p className="mt-0.5 font-mono text-foreground tabular">
                              {selectedTelemetry?.startedAt
                                ? formatTime(selectedTelemetry.startedAt, language)
                                : 'Not started'}
                            </p>
                          </div>
                          <div className="rounded-lg bg-muted/40 p-2">
                            <p className="text-[10px] text-muted-foreground">Duration</p>
                            <p className="mt-0.5 font-mono text-foreground tabular">
                              {formatDurationMs(selectedTelemetry?.durationMs)}
                            </p>
                          </div>
                        </div>
                      </div>

                      {selectedTelemetry?.latestRecord?.exception ? (
                        <div className="min-w-0 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs">
                          <p className="break-words font-semibold text-destructive">
                            Exception: {selectedTelemetry.latestRecord.exception.message}
                          </p>
                          {selectedTelemetry.latestRecord.exception.stackTrace ? (
                            <pre className="mt-2 max-h-36 overflow-auto whitespace-pre-wrap break-words font-mono text-[10px] text-destructive/90">
                              {selectedTelemetry.latestRecord.exception.stackTrace}
                            </pre>
                          ) : null}
                        </div>
                      ) : null}

                      {selectedTelemetry?.latestRecord?.activityState ? (
                        <div className="min-w-0 rounded-xl border border-border/80 bg-background/60 p-3">
                          <p className="mb-1.5 text-[11px] font-semibold text-foreground">
                            Evaluated Inputs / Activity State
                          </p>
                          <pre className="max-h-44 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted/50 p-2 font-mono text-[10px] text-foreground">
                            {JSON.stringify(selectedTelemetry.latestRecord.activityState, null, 2)}
                          </pre>
                        </div>
                      ) : null}

                      {selectedTelemetry?.latestRecord?.outputs &&
                      Object.keys(selectedTelemetry.latestRecord.outputs).length > 0 ? (
                        <div className="min-w-0 rounded-xl border border-border/80 bg-background/60 p-3">
                          <p className="mb-1.5 text-[11px] font-semibold text-foreground">
                            Activity Outputs
                          </p>
                          <pre className="max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-muted/50 p-2 font-mono text-[10px] text-foreground">
                            {JSON.stringify(selectedTelemetry.latestRecord.outputs, null, 2)}
                          </pre>
                        </div>
                      ) : null}

                      {selectedTelemetry && selectedTelemetry.logs.length > 0 ? (
                        <div className="min-w-0 rounded-xl border border-border/80 bg-background/60 p-3">
                          <p className="mb-2 text-[11px] font-semibold text-foreground">
                            Node Journal Events ({selectedTelemetry.logs.length})
                          </p>
                          <div className="space-y-1.5">
                            {selectedTelemetry.logs.map((log) => (
                              <div
                                key={log.id ?? String(log.sequence)}
                                className="flex items-start justify-between gap-2 rounded-lg border border-border/50 px-2.5 py-1.5 text-[11px]"
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="break-words font-medium text-foreground">
                                    {log.eventName || 'Event'}
                                  </span>
                                  {log.message ? (
                                    <p className="break-words text-[10px] text-muted-foreground">{log.message}</p>
                                  ) : null}
                                </div>
                                <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular">
                                  {log.timestamp ? formatTime(log.timestamp, language) : '—'}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      ) : null}
                    </div>
                  ) : (
                    <p className="py-10 text-center text-xs text-muted-foreground">
                      Select an activity node on the canvas to view its execution state and timing.
                    </p>
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="journal" className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden">
              <ScrollArea className="min-h-0 min-w-0 flex-1 [&>[data-radix-scroll-area-viewport]>div]:!block">
                <div className="min-w-0 space-y-2 p-3">
                  {journalItems.length === 0 ? (
                    <div className="py-10 text-center text-xs text-muted-foreground">
                      <History className="mx-auto mb-2 size-5" />
                      No execution journal entries recorded.
                    </div>
                  ) : (
                    journalItems.map((entry, idx) => (
                      <button
                        key={entry.id ?? idx}
                        type="button"
                        onClick={() => {
                          if (entry.activityId) {
                            setSelectedActivityId(entry.activityId);
                            setActiveTab('node');
                          }
                        }}
                        className="flex w-full min-w-0 items-start justify-between gap-2 rounded-xl border border-border/70 bg-background/60 p-2.5 text-left transition-colors hover:border-primary/50"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Badge variant="outline" className="shrink-0 px-1.5 py-0 font-mono text-[9px] tabular">
                              #{String(entry.sequence ?? idx + 1)}
                            </Badge>
                            <span className="min-w-0 break-words text-xs font-medium text-foreground">
                              {entry.activityName || entry.activityType?.split('.').pop()}
                            </span>
                            <Badge variant="info" className="shrink-0 px-1.5 py-0 text-[9px]">
                              {entry.eventName}
                            </Badge>
                          </div>
                          {entry.message ? (
                            <p className="mt-1 break-words text-[11px] text-muted-foreground">{entry.message}</p>
                          ) : null}
                        </div>
                        <span className="shrink-0 font-mono text-[10px] text-muted-foreground tabular">
                          {entry.timestamp ? formatTime(entry.timestamp, language) : '—'}
                        </span>
                      </button>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="variables" className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden">
              <ScrollArea className="min-h-0 min-w-0 flex-1 [&>[data-radix-scroll-area-viewport]>div]:!block">
                <div className="min-w-0 space-y-3 p-3">
                  {hasWorkflowInputs ? (
                    <div className="min-w-0 space-y-1.5 rounded-xl border border-border/80 bg-background/60 p-2.5">
                      <p className="text-[11px] font-semibold text-foreground">Workflow Inputs</p>
                      <pre className="max-h-36 overflow-auto whitespace-pre-wrap break-words rounded bg-muted/50 px-2 py-1.5 font-mono text-[10px] text-foreground">
                        {JSON.stringify(workflowInputs, null, 2)}
                      </pre>
                    </div>
                  ) : (
                    <div className="rounded-xl border border-dashed border-border/70 bg-muted/20 p-2.5 text-[11px] text-muted-foreground">
                      No persisted workflow inputs in <code className="font-mono">workflowState.input</code>.
                      Declare inputs with <strong className="text-foreground">Workflow Instance</strong> storage in Studio I/O to persist runtime inputs here.
                    </div>
                  )}

                  {hasWorkflowOutputs ? (
                    <div className="min-w-0 space-y-1.5 rounded-xl border border-success/40 bg-success/10 p-2.5">
                      <p className="text-[11px] font-semibold text-foreground">Workflow Outputs</p>
                      <pre className="max-h-36 overflow-auto whitespace-pre-wrap break-words rounded bg-card/80 px-2 py-1.5 font-mono text-[10px] text-foreground">
                        {JSON.stringify(workflowOutputs, null, 2)}
                      </pre>
                    </div>
                  ) : null}

                  {resolvedVariables.length === 0 ? (
                    <div className="py-10 text-center text-xs text-muted-foreground">
                      <VariableIcon className="mx-auto mb-2 size-5" />
                      No runtime variables resolved for this instance.
                    </div>
                  ) : (
                    resolvedVariables.map((v) => (
                      <div
                        key={v.id}
                        className="min-w-0 space-y-2 rounded-xl border border-border/70 bg-background/60 p-2.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="min-w-0 break-all font-mono text-xs font-semibold text-foreground">
                            {v.name}
                          </span>
                          <Can I="update" a="Workflow">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-6 shrink-0 px-2 text-[11px]"
                              onClick={() => {
                                setEditingVarId(v.id);
                                setEditingVarValue(
                                  typeof v.value === 'string'
                                    ? v.value
                                    : JSON.stringify(v.value ?? ''),
                                );
                              }}
                            >
                              Edit Value
                            </Button>
                          </Can>
                        </div>

                        {editingVarId === v.id ? (
                          <div className="flex items-center gap-1.5">
                            <Input
                              value={editingVarValue}
                              onChange={(e) => setEditingVarValue(e.target.value)}
                              className="h-7 min-w-0 flex-1 font-mono text-xs"
                            />
                            <Button
                              size="sm"
                              disabled={updateVarMut.isPending}
                              onClick={() =>
                                updateVarMut.mutate({
                                  id: instanceId,
                                  variables: [{ id: v.id, value: editingVarValue }],
                                })
                              }
                            >
                              Save
                            </Button>
                          </div>
                        ) : (
                          <pre className="max-h-48 overflow-auto whitespace-pre-wrap break-words rounded bg-muted/50 px-2 py-1 font-mono text-[11px] text-foreground">
                            {typeof v.value === 'string'
                              ? v.value
                              : JSON.stringify(v.value, null, 2)}
                          </pre>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </ScrollArea>
            </TabsContent>

            <TabsContent value="incidents" className="mt-0 flex min-h-0 flex-1 flex-col overflow-hidden data-[state=inactive]:hidden">
              <ScrollArea className="min-h-0 min-w-0 flex-1 [&>[data-radix-scroll-area-viewport]>div]:!block">
                <div className="min-w-0 space-y-3 p-3">
                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-foreground">
                      Active Bookmarks ({bookmarks.length})
                    </p>
                    {bookmarks.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground">No suspended bookmarks.</p>
                    ) : (
                      bookmarks.map((bm) => (
                        <div
                          key={bm.id ?? bm.hash}
                          className="flex items-center justify-between gap-2 rounded-xl border border-warning/40 bg-warning/10 p-2.5"
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <BookmarkIcon className="size-3.5 shrink-0 text-warning" />
                              <span className="truncate text-xs font-semibold text-foreground">
                                {bm.name || 'Bookmark'}
                              </span>
                            </div>
                            <p className="break-all font-mono text-[10px] text-muted-foreground">
                              activity: {bm.activityId} · {bm.hash}
                            </p>
                          </div>
                          <Can I="execute" a="Workflow">
                            <Button
                              size="sm"
                              variant="outline"
                              className="shrink-0"
                              disabled={resumeBookmarkMut.isPending}
                              onClick={() =>
                                resumeBookmarkMut.mutate({
                                  bookmarkId: bm.id,
                                  workflowInstanceId: instanceId,
                                })
                              }
                            >
                              <Play className="size-3" />
                              Resume
                            </Button>
                          </Can>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="space-y-2">
                    <p className="text-xs font-semibold text-foreground">
                      Incidents ({incidents.length})
                    </p>
                    {incidents.length === 0 ? (
                      <p className="text-[11px] text-muted-foreground">No incidents recorded.</p>
                    ) : (
                      incidents.map((inc, idx) => (
                        <div
                          key={`${inc.activityId ?? idx}-${inc.timestamp ?? idx}`}
                          className="min-w-0 rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="min-w-0 flex-1 break-all font-semibold text-destructive">
                              {inc.activityType?.split('.').pop()} · {inc.activityId}
                            </span>
                            <span className="shrink-0 font-mono text-[10px] text-muted-foreground">
                              {inc.timestamp ? formatTime(inc.timestamp, language) : '—'}
                            </span>
                          </div>
                          <p className="mt-1 break-words text-[11px] text-foreground">{inc.message}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </ScrollArea>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  );
}
