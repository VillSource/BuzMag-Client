import type { Edge, Node } from '@xyflow/react';
import type {
  ActivityDescriptor,
  ActivityExecutionRecord,
  ActivityExecutionRecordSummary,
  ActivityStatusKey,
  ElsaBoundOutput,
  ElsaConnection,
  ElsaFlowchartActivity,
  ElsaFlowchartRoot,
  ElsaFlowEdgeData,
  ElsaFlowNodeData,
  ElsaFlowSwitchCase,
  ElsaWrappedInput,
  InputDescriptor,
  LinkedWorkflowDefinitionModel,
  NodeExecutionTelemetry,
  OutputDescriptor,
  ResolvedPortDefinition,
  SaveWorkflowDefinitionRequest,
  WorkflowExecutionLogRecord,
  WorkflowStudioDraftState,
} from '@/modules/workflows/types/elsa.types';

export function createClientId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

export function toCamelCase(name: string): string {
  if (!name) return name;
  return name.charAt(0).toLowerCase() + name.slice(1);
}

export function toPascalCase(name: string): string {
  if (!name) return name;
  return name.charAt(0).toUpperCase() + name.slice(1);
}

/** Reads an activity property regardless of camelCase vs PascalCase serialization. */
export function getActivityProp(activity: ElsaFlowchartActivity, propName: string): unknown {
  if (propName in activity && activity[propName] !== undefined) return activity[propName];
  const camel = toCamelCase(propName);
  if (camel in activity && activity[camel] !== undefined) return activity[camel];
  const pascal = toPascalCase(propName);
  if (pascal in activity && activity[pascal] !== undefined) return activity[pascal];
  return undefined;
}

/** Writes an activity property preserving existing key casing or defaulting to camelCase. */
export function setActivityProp(
  activity: ElsaFlowchartActivity,
  propName: string,
  value: unknown,
): ElsaFlowchartActivity {
  const camel = toCamelCase(propName);
  const pascal = toPascalCase(propName);
  const targetKey =
    pascal in activity && !(camel in activity) ? pascal : camel in activity ? camel : camel;

  const next: ElsaFlowchartActivity = { ...activity };
  if (targetKey !== pascal && pascal in next) delete next[pascal];
  if (targetKey !== camel && camel in next) delete next[camel];
  next[targetKey] = value;
  return next;
}

export function isWrappedInputValue(raw: unknown): raw is ElsaWrappedInput {
  return (
    typeof raw === 'object' &&
    raw !== null &&
    'expression' in raw &&
    typeof (raw as ElsaWrappedInput).expression === 'object'
  );
}

export function readWrappedInput(
  activity: ElsaFlowchartActivity,
  input: InputDescriptor,
): ElsaWrappedInput {
  const propName = input.name ?? '';
  const raw = getActivityProp(activity, propName);
  const typeName =
    typeof input.typeName === 'string' && input.typeName.length > 0 ? input.typeName : 'Object';

  if (isWrappedInputValue(raw)) {
    return {
      typeName: raw.typeName || typeName,
      expression: {
        type: raw.expression?.type || input.defaultSyntax || 'Literal',
        value: raw.expression?.value ?? '',
      },
      ...(raw.memoryReference ? { memoryReference: raw.memoryReference } : {}),
    };
  }

  return {
    typeName,
    expression: {
      type: input.defaultSyntax || 'Literal',
      value: raw !== undefined ? raw : (input.defaultValue ?? ''),
    },
  };
}

export function readBoundOutput(
  activity: ElsaFlowchartActivity,
  output: OutputDescriptor,
): ElsaBoundOutput | null {
  const raw = getActivityProp(activity, output.name ?? '');
  if (
    typeof raw === 'object' &&
    raw !== null &&
    'memoryReference' in raw &&
    typeof (raw as ElsaBoundOutput).memoryReference?.id === 'string'
  ) {
    return raw as ElsaBoundOutput;
  }
  return null;
}

export function readFlowSwitchCases(activity: ElsaFlowchartActivity): ElsaFlowSwitchCase[] {
  const raw = getActivityProp(activity, 'Cases');
  if (!Array.isArray(raw)) return [];
  return raw
    .filter((entry): entry is Record<string, unknown> => typeof entry === 'object' && entry !== null)
    .map((entry, idx) => ({
      label: typeof entry.label === 'string' ? entry.label : `Case ${idx + 1}`,
      condition:
        typeof entry.condition === 'object' && entry.condition !== null
          ? {
              type: String((entry.condition as { type?: unknown }).type ?? 'Literal'),
              value: (entry.condition as { value?: unknown }).value ?? '',
            }
          : { type: 'Literal', value: '' },
    }));
}

export function readForkBranches(activity: ElsaFlowchartActivity): string[] {
  const raw = getActivityProp(activity, 'Branches');
  if (Array.isArray(raw)) {
    return raw.map((item) => String(item)).filter(Boolean);
  }
  if (isWrappedInputValue(raw) && Array.isArray(raw.expression?.value)) {
    return raw.expression.value.map((item) => String(item)).filter(Boolean);
  }
  return ['Branch 1', 'Branch 2'];
}

/**
 * Resolves all outbound ports for an activity from its server ActivityDescriptor
 * plus dynamic ports (FlowSwitch cases, FlowFork branches).
 */
export function resolveActivityOutboundPorts(
  activity: ElsaFlowchartActivity,
  descriptor?: ActivityDescriptor,
): ResolvedPortDefinition[] {
  const ports: ResolvedPortDefinition[] = [];

  if (activity.type === 'Elsa.FlowSwitch' || activity.type === 'Elsa.Switch') {
    for (const c of readFlowSwitchCases(activity)) {
      if (c.label.trim()) {
        ports.push({ name: c.label, displayName: c.label, type: 'Flow' });
      }
    }
  }

  if (activity.type === 'Elsa.FlowFork') {
    for (const branch of readForkBranches(activity)) {
      ports.push({ name: branch, displayName: branch, type: 'Flow' });
    }
  }

  if (descriptor?.ports && descriptor.ports.length > 0) {
    for (const port of descriptor.ports) {
      if (!port.name) continue;
      if (port.isBrowsable === false) continue;
      if (!ports.some((p) => p.name === port.name)) {
        ports.push({
          name: port.name,
          displayName: port.displayName || port.name,
          type: port.type === 'Embedded' ? 'Embedded' : 'Flow',
        });
      }
    }
  }

  // Standard activities without explicit ports expose a "Done" flow port unless terminal
  if (ports.length === 0 && !descriptor?.isTerminal && activity.type !== 'Elsa.End' && activity.type !== 'Elsa.Finish') {
    ports.push({ name: 'Done', displayName: 'Done', type: 'Flow' });
  }

  return ports;
}

export function createActivityFromDescriptor(
  descriptor: ActivityDescriptor,
  flowchartNodeId: string,
  position: { x: number; y: number },
  existingActivities: ElsaFlowchartActivity[],
): ElsaFlowchartActivity {
  const shortId = createClientId('act');
  const baseName = (descriptor.name || 'Activity').replace(/[^a-zA-Z0-9_]/g, '');
  let suffix = existingActivities.length + 1;
  while (existingActivities.some((a) => a.name === `${baseName}${suffix}`)) {
    suffix += 1;
  }

  let activity: ElsaFlowchartActivity = {
    id: shortId,
    nodeId: `${flowchartNodeId}:${shortId}`,
    name: `${baseName}${suffix}`,
    type: descriptor.typeName || 'Elsa.WriteLine',
    version: Number(descriptor.version ?? 1),
    customProperties: {
      canStartWorkflow: Boolean(descriptor.isStart),
      runAsynchronously: Boolean(descriptor.runAsynchronously),
    },
    metadata: {
      designer: {
        position: { x: Math.round(position.x), y: Math.round(position.y) },
        size: { width: 256, height: 96 },
      },
      displayText: descriptor.displayName || descriptor.name || 'Activity',
    },
  };

  for (const input of descriptor.inputs ?? []) {
    if (!input.name) continue;
    if (input.uiHint === 'flow-switch-editor' || input.uiHint === 'switch-editor') {
      activity = setActivityProp(activity, input.name, []);
      continue;
    }
    if (input.uiHint === 'dynamic-outcomes') {
      activity = setActivityProp(activity, input.name, ['Branch 1', 'Branch 2']);
      continue;
    }
    if (input.defaultValue !== undefined && input.defaultValue !== null) {
      if (input.isWrapped !== false) {
        const wrapped: ElsaWrappedInput = {
          typeName: typeof input.typeName === 'string' ? input.typeName : 'Object',
          expression: {
            type: input.defaultSyntax || 'Literal',
            value: input.defaultValue,
          },
        };
        activity = setActivityProp(activity, input.name, wrapped);
      } else {
        activity = setActivityProp(activity, input.name, input.defaultValue);
      }
    }
  }

  return activity;
}

/**
 * Computes a deterministic left-to-right layered layout using topological BFS.
 * Used when clicking "Auto-Layout" or opening code-first workflows lacking designer coordinates.
 */
export function computeTopologicalPositions(
  activities: ElsaFlowchartActivity[],
  connections: ElsaConnection[],
): Map<string, { x: number; y: number }> {
  const positions = new Map<string, { x: number; y: number }>();
  if (activities.length === 0) return positions;

  const incomingCount = new Map<string, number>();
  const adjacency = new Map<string, string[]>();

  for (const act of activities) {
    incomingCount.set(act.id, 0);
    adjacency.set(act.id, []);
  }

  for (const conn of connections) {
    if (!incomingCount.has(conn.target.activity) || !adjacency.has(conn.source.activity)) continue;
    adjacency.get(conn.source.activity)?.push(conn.target.activity);
    incomingCount.set(conn.target.activity, (incomingCount.get(conn.target.activity) ?? 0) + 1);
  }

  const rank = new Map<string, number>();
  const queue: string[] = [];

  for (const act of activities) {
    const isStart =
      act.customProperties?.canStartWorkflow ||
      act.type === 'Elsa.Start' ||
      (incomingCount.get(act.id) ?? 0) === 0;
    if (isStart && (incomingCount.get(act.id) ?? 0) === 0) {
      rank.set(act.id, 0);
      queue.push(act.id);
    }
  }

  if (queue.length === 0) {
    rank.set(activities[0].id, 0);
    queue.push(activities[0].id);
  }

  while (queue.length > 0) {
    const currentId = queue.shift();
    if (!currentId) continue;
    const currentRank = rank.get(currentId) ?? 0;
    for (const nextId of adjacency.get(currentId) ?? []) {
      const nextRank = currentRank + 1;
      if (!rank.has(nextId) || (rank.get(nextId) ?? 0) < nextRank) {
        rank.set(nextId, nextRank);
        queue.push(nextId);
      }
      const remaining = (incomingCount.get(nextId) ?? 1) - 1;
      incomingCount.set(nextId, remaining);
    }
  }

  // Assign any disconnected islands
  let fallbackRank = 0;
  for (const act of activities) {
    if (!rank.has(act.id)) {
      rank.set(act.id, fallbackRank);
      fallbackRank += 1;
    }
  }

  const columns = new Map<number, ElsaFlowchartActivity[]>();
  for (const act of activities) {
    const r = rank.get(act.id) ?? 0;
    const bucket = columns.get(r) ?? [];
    bucket.push(act);
    columns.set(r, bucket);
  }

  for (const [col, items] of columns.entries()) {
    items.forEach((act, row) => {
      positions.set(act.id, {
        x: 80 + col * 330,
        y: 80 + row * 170,
      });
    });
  }

  return positions;
}

export function createEmptyDraftState(definitionId?: string): WorkflowStudioDraftState {
  const defId = definitionId && definitionId !== 'new' ? definitionId : createClientId('wf');
  const startId = createClientId('act');
  const flowchartNodeId = `${defId}:flowchart`;

  return {
    definitionId: defId,
    id: createClientId('ver'),
    version: 1,
    name: 'Untitled Workflow',
    description: '',
    isPublished: false,
    isReadonly: false,
    usableAsActivity: false,
    autoUpdateConsumingWorkflows: false,
    activationStrategyType: 'AllowAlwaysStrategy',
    incidentStrategyType: 'ContinueWithIncidentsStrategy',
    commitStrategyName: '',
    outcomes: [],
    labelIds: [],
    variables: [],
    inputs: [],
    outputs: [],
    activities: [
      {
        id: startId,
        nodeId: `${flowchartNodeId}:${startId}`,
        name: 'Start1',
        type: 'Elsa.Start',
        version: 1,
        customProperties: { canStartWorkflow: true, runAsynchronously: false },
        metadata: {
          designer: { position: { x: 100, y: 180 }, size: { width: 240, height: 86 } },
          displayText: 'Start',
        },
      },
    ],
    connections: [],
  };
}

export function extractFlowchartRoot(model: LinkedWorkflowDefinitionModel): {
  activities: ElsaFlowchartActivity[];
  connections: ElsaConnection[];
} {
  const root = model.root as ElsaFlowchartRoot | null | undefined;
  if (!root) return { activities: [], connections: [] };

  // Standard Flowchart root
  if (Array.isArray(root.activities)) {
    return {
      activities: root.activities,
      connections: Array.isArray(root.connections) ? root.connections : [],
    };
  }

  // Non-flowchart single root activity fallback (wrap visually)
  if (root.id && root.type) {
    return {
      activities: [root],
      connections: [],
    };
  }

  return { activities: [], connections: [] };
}

export function modelToDraftState(
  model: LinkedWorkflowDefinitionModel,
  labelIds: string[] = [],
): WorkflowStudioDraftState {
  const { activities, connections } = extractFlowchartRoot(model);
  const needsAutoLayout =
    activities.length > 1 &&
    activities.every((a) => {
      const pos = a.metadata?.designer?.position;
      return !pos || (pos.x === 0 && pos.y === 0);
    });

  const autoPositions = needsAutoLayout
    ? computeTopologicalPositions(activities, connections)
    : null;

  const normalizedActivities = activities.map((act, index) => {
    const pos = act.metadata?.designer?.position;
    const resolvedPos =
      pos && (pos.x !== 0 || pos.y !== 0)
        ? pos
        : (autoPositions?.get(act.id) ?? { x: 100 + index * 290, y: 180 });
    return {
      ...act,
      metadata: {
        ...act.metadata,
        designer: {
          ...act.metadata?.designer,
          position: resolvedPos,
        },
      },
    };
  });

  const activationRaw = model.options?.activationStrategyType;
  const incidentRaw = model.options?.incidentStrategyType;

  return {
    definitionId: model.definitionId || createClientId('wf'),
    id: model.id || createClientId('ver'),
    version: Number(model.version ?? 1),
    name: model.name || 'Untitled Workflow',
    description: model.description || '',
    isPublished: Boolean(model.isPublished),
    isReadonly: Boolean(model.isReadonly),
    usableAsActivity: Boolean(model.usableAsActivity ?? model.options?.usableAsActivity),
    autoUpdateConsumingWorkflows: Boolean(model.options?.autoUpdateConsumingWorkflows),
    activationStrategyType:
      typeof activationRaw === 'string' ? activationRaw : 'AllowAlwaysStrategy',
    incidentStrategyType:
      typeof incidentRaw === 'string' ? incidentRaw : 'ContinueWithIncidentsStrategy',
    commitStrategyName: model.options?.commitStrategyName || '',
    outcomes: model.outcomes ?? [],
    labelIds,
    variables: (model.variables ?? []).map((v) => ({ ...v })),
    inputs: model.inputs ?? [],
    outputs: model.outputs ?? [],
    activities: normalizedActivities,
    connections: connections.map((c) => ({ ...c })),
  };
}

export function draftStateToReactFlow(
  draft: WorkflowStudioDraftState,
  descriptorsMap: Map<string, ActivityDescriptor>,
  handlers?: {
    readOnly?: boolean;
    onDeleteNode?: (nodeId: string) => void;
    onDeleteEdge?: (edgeId: string) => void;
    telemetryMap?: Map<string, NodeExecutionTelemetry>;
  },
): {
  nodes: Node<ElsaFlowNodeData>[];
  edges: Edge<ElsaFlowEdgeData>[];
} {
  const nodes: Node<ElsaFlowNodeData>[] = draft.activities.map((activity, idx) => {
    const descriptor = descriptorsMap.get(activity.type);
    const position = activity.metadata?.designer?.position ?? { x: 100 + idx * 280, y: 160 };
    const outboundPorts = resolveActivityOutboundPorts(activity, descriptor);
    const execution = handlers?.telemetryMap?.get(activity.id);

    return {
      id: activity.id,
      type: 'elsaActivity',
      position,
      data: {
        activity,
        descriptor,
        outboundPorts,
        variables: draft.variables,
        execution,
        readOnly: handlers?.readOnly,
        onDeleteNode: handlers?.onDeleteNode,
      },
    };
  });

  const edges: Edge<ElsaFlowEdgeData>[] = draft.connections.map((conn, index) => {
    const sourcePort = conn.source.port || 'Done';
    const targetPort = conn.target.port || 'In';
    const sourceTelemetry = handlers?.telemetryMap?.get(conn.source.activity);
    const targetTelemetry = handlers?.telemetryMap?.get(conn.target.activity);
    const isExecuted = Boolean(
      sourceTelemetry &&
        sourceTelemetry.status === 'Completed' &&
        targetTelemetry &&
        targetTelemetry.status !== 'Pending',
    );

    return {
      id: `edge:${conn.source.activity}:${sourcePort}->${conn.target.activity}:${targetPort}:${index}`,
      type: 'elsaConnection',
      source: conn.source.activity,
      sourceHandle: sourcePort,
      target: conn.target.activity,
      targetHandle: targetPort,
      animated: Boolean(targetTelemetry?.status === 'Running'),
      data: {
        sourcePort,
        targetPort,
        readOnly: handlers?.readOnly,
        isExecuted,
        onDeleteEdge: handlers?.onDeleteEdge,
      },
    };
  });

  return { nodes, edges };
}

export function buildSaveWorkflowRequest(
  draft: WorkflowStudioDraftState,
  nodes: Node<ElsaFlowNodeData>[],
  edges: Edge<ElsaFlowEdgeData>[],
  publish: boolean,
): SaveWorkflowDefinitionRequest {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const serializedActivities: ElsaFlowchartActivity[] = draft.activities.map((act) => {
    const flowNode = nodeMap.get(act.id);
    const position = flowNode?.position ?? act.metadata?.designer?.position ?? { x: 100, y: 100 };
    return {
      ...act,
      nodeId: act.nodeId || `${draft.definitionId}:flowchart:${act.id}`,
      metadata: {
        ...act.metadata,
        designer: {
          ...act.metadata?.designer,
          position: { x: Math.round(position.x), y: Math.round(position.y) },
        },
      },
    };
  });

  const serializedConnections: ElsaConnection[] = edges.map((edge) => ({
    source: {
      activity: edge.source,
      port: edge.sourceHandle || edge.data?.sourcePort || 'Done',
    },
    target: {
      activity: edge.target,
      port: edge.targetHandle || edge.data?.targetPort || 'In',
    },
    vertices: [],
  }));

  const root: ElsaFlowchartRoot = {
    id: 'flowchart',
    nodeId: `${draft.definitionId}:flowchart`,
    name: 'Flowchart1',
    type: 'Elsa.Flowchart',
    version: 1,
    customProperties: {
      notFoundConnections: [],
      canStartWorkflow: false,
      runAsynchronously: false,
    },
    metadata: {},
    activities: serializedActivities,
    connections: serializedConnections,
  };

  return {
    publish,
    model: {
      id: draft.id,
      definitionId: draft.definitionId,
      name: draft.name.trim() || 'Untitled Workflow',
      description: draft.description.trim() || null,
      version: draft.version,
      toolVersion: '3.0.0',
      variables: draft.variables,
      inputs: draft.inputs,
      outputs: draft.outputs,
      outcomes: draft.outcomes,
      usableAsActivity: draft.usableAsActivity,
      options: {
        activationStrategyType: draft.activationStrategyType || null,
        incidentStrategyType: draft.incidentStrategyType || null,
        commitStrategyName: draft.commitStrategyName || null,
        usableAsActivity: draft.usableAsActivity,
        autoUpdateConsumingWorkflows: draft.autoUpdateConsumingWorkflows,
      },
      root,
    },
  };
}

/**
 * Matches Elsa ActivityExecutionRecordSummary, ActivityExecutionRecord, and
 * WorkflowExecutionLogRecord entries back to each flowchart node ID.
 */
export function buildNodeTelemetryMap(
  activities: ElsaFlowchartActivity[],
  summaries: ActivityExecutionRecordSummary[],
  executions: ActivityExecutionRecord[],
  journal: WorkflowExecutionLogRecord[],
): Map<string, NodeExecutionTelemetry> {
  const map = new Map<string, NodeExecutionTelemetry>();

  const matchesActivity = (
    act: ElsaFlowchartActivity,
    recordActivityId?: string,
    recordNodeId?: string,
  ): boolean => {
    if (recordActivityId && recordActivityId === act.id) return true;
    if (recordNodeId && act.nodeId && recordNodeId === act.nodeId) return true;
    if (recordNodeId && recordNodeId.endsWith(`:${act.id}`)) return true;
    return false;
  };

  for (const act of activities) {
    const actSummaries = summaries.filter((s) =>
      matchesActivity(act, s.activityId, s.activityNodeId),
    );
    const actRecords = executions
      .filter((r) => matchesActivity(act, r.activityId, r.activityNodeId))
      .sort((a, b) => Date.parse(b.startedAt ?? '') - Date.parse(a.startedAt ?? ''));
    const actLogs = journal
      .filter((l) => matchesActivity(act, l.activityId, l.activityNodeId))
      .sort((a, b) => Number(a.sequence ?? 0) - Number(b.sequence ?? 0));

    if (actSummaries.length === 0 && actRecords.length === 0 && actLogs.length === 0) {
      continue;
    }

    const latestRecord = actRecords[0];
    const latestSummary = [...actSummaries].sort(
      (a, b) => Date.parse(b.startedAt ?? '') - Date.parse(a.startedAt ?? ''),
    )[0];

    const startedAt = latestRecord?.startedAt ?? latestSummary?.startedAt;
    const completedAt = latestRecord?.completedAt ?? latestSummary?.completedAt ?? null;
    const status: ActivityStatusKey =
      latestRecord?.status ?? latestSummary?.status ?? 'Pending';

    let durationMs: number | null = null;
    if (startedAt && completedAt) {
      const diff = Date.parse(completedAt) - Date.parse(startedAt);
      if (Number.isFinite(diff) && diff >= 0) durationMs = diff;
    }

    const faultCount = Math.max(
      ...actRecords.map((r) => Number(r.aggregateFaultCount ?? 0)),
      ...actSummaries.map((s) => Number(s.aggregateFaultCount ?? 0)),
      0,
    );

    const hasBookmarks =
      actRecords.some((r) => Boolean(r.hasBookmarks)) ||
      actSummaries.some((s) => Boolean(s.hasBookmarks));

    map.set(act.id, {
      activityId: act.id,
      activityNodeId: act.nodeId,
      status,
      executionCount: Math.max(actRecords.length, actSummaries.length, 1),
      faultCount,
      hasBookmarks,
      startedAt,
      completedAt,
      durationMs,
      latestRecord,
      records: actRecords,
      logs: actLogs,
    });
  }

  return map;
}

export function formatDurationMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms)) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  if (ms < 60_000) return `${(ms / 1000).toFixed(2)} s`;
  const mins = Math.floor(ms / 60_000);
  const secs = Math.round((ms % 60_000) / 1000);
  if (mins < 60) return `${mins}m ${secs}s`;
  const hrs = Math.floor(mins / 60);
  return `${hrs}h ${mins % 60}m`;
}

export function computeDurationBetween(
  startIso?: string | null,
  endIso?: string | null,
): number | null {
  if (!startIso) return null;
  const start = Date.parse(startIso);
  const end = endIso ? Date.parse(endIso) : Date.now();
  if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
  return Math.max(0, end - start);
}
