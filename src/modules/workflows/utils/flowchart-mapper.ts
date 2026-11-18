import type { Edge, Node } from '@xyflow/react';
import type {
  ActivityDescriptor,
  ActivityExecutionRecord,
  ActivityExecutionRecordSummary,
  ActivityStatusKey,
  ElsaActivityCustomProperties,
  ElsaBoundOutput,
  ElsaConnection,
  ElsaFlowchartActivity,
  ElsaFlowchartRoot,
  ElsaFlowEdgeData,
  ElsaFlowNodeData,
  ElsaFlowSwitchCase,
  ElsaGroupNodeData,
  ElsaWrappedInput,
  InputDescriptor,
  LinkedWorkflowDefinitionModel,
  NodeExecutionTelemetry,
  OutputDescriptor,
  ResolvedPortDefinition,
  SaveWorkflowDefinitionRequest,
  VariableDefinition,
  WorkflowExecutionLogRecord,
  WorkflowStudioDraftState,
} from '@/modules/workflows/types/elsa.types';

export type ElsaStudioNode = Node<ElsaFlowNodeData | ElsaGroupNodeData>;

const LEAF_WIDTH = 264;
const LEAF_BASE_HEIGHT = 112;
const GROUP_PAD_X = 20;
const GROUP_PAD_TOP = 58;
const GROUP_PAD_BOTTOM = 20;
const MIN_GROUP_WIDTH = 340;
const MIN_GROUP_HEIGHT = 190;
const COLLAPSED_GROUP_WIDTH = 264;
const COLLAPSED_GROUP_HEIGHT = 96;
const SLOT_HEADER_TOP = 48;

const KNOWN_CONTAINER_TYPES = new Set([
  'Elsa.FlowNode',
  'Elsa.Flowchart',
  'Elsa.For',
  'Elsa.ForEach',
  'Elsa.While',
  'Elsa.ParallelForEach',
  'Elsa.If',
  'Elsa.Sequence',
  'Elsa.Parallel',
  'Elsa.Switch',
  'Elsa.TryCatch',
]);

const KNOWN_EMBEDDED_PROP_KEYS = [
  'body',
  'then',
  'else',
  'default',
  'finally',
  'catch',
  'child',
] as const;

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

/** Reads an object field regardless of camelCase vs PascalCase serialization. */
function readCaseField<T = unknown>(obj: Record<string, unknown>, key: string): T | undefined {
  if (key in obj && obj[key] !== undefined) return obj[key] as T;
  const camel = toCamelCase(key);
  if (camel in obj && obj[camel] !== undefined) return obj[camel] as T;
  const pascal = toPascalCase(key);
  if (pascal in obj && obj[pascal] !== undefined) return obj[pascal] as T;
  return undefined;
}

/** Reads an activity property regardless of camelCase vs PascalCase serialization. */
export function getActivityProp(activity: ElsaFlowchartActivity, propName: string): unknown {
  return readCaseField(activity, propName);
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

export function isVariableObject(raw: unknown): raw is Partial<VariableDefinition> & { name?: string; id?: string } {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) return false;
  const rec = raw as Record<string, unknown>;
  return (
    ('id' in rec || 'name' in rec) &&
    ('storageDriverTypeName' in rec || 'typeName' in rec)
  );
}

export function buildVariableExpressionValue(variable: VariableDefinition): Record<string, unknown> {
  return {
    id: variable.id,
    name: variable.name,
    typeName: variable.typeName,
    ...(variable.isArray ? { isArray: true } : {}),
    value: variable.value ?? null,
    storageDriverTypeName: variable.storageDriverTypeName ?? 'WorkflowInstanceStorageDriver',
  };
}

export function resolveVariableRef(
  rawVal: unknown,
  memoryRefId: string | undefined,
  variables: VariableDefinition[],
): { id: string; name: string; variable?: VariableDefinition; rawObject?: Record<string, unknown> } | null {
  if (memoryRefId) {
    const byMem = variables.find((v) => v.id === memoryRefId);
    if (byMem) return { id: byMem.id, name: byMem.name, variable: byMem };
  }

  if (typeof rawVal === 'object' && rawVal !== null && !Array.isArray(rawVal)) {
    const rec = rawVal as Record<string, unknown>;
    const objId = typeof rec.id === 'string' ? rec.id : '';
    const objName = typeof rec.name === 'string' ? rec.name : '';
    const matched =
      (objId ? variables.find((v) => v.id === objId) : undefined) ??
      (objName ? variables.find((v) => v.name === objName) : undefined);
    if (matched) {
      return { id: matched.id, name: matched.name, variable: matched, rawObject: rec };
    }
    if (objId || objName) {
      return { id: objId || objName, name: objName || objId, rawObject: rec };
    }
  }

  if (typeof rawVal === 'string' && rawVal.trim()) {
    const trimmed = rawVal.trim();
    const matched = variables.find((v) => v.id === trimmed || v.name === trimmed);
    if (matched) {
      return { id: matched.id, name: matched.name, variable: matched };
    }
    return { id: trimmed, name: trimmed };
  }

  if (memoryRefId) {
    return { id: memoryRefId, name: memoryRefId };
  }

  return null;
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
 * Resolves all Flow outbound ports for an activity from its server ActivityDescriptor
 * plus dynamic ports (FlowSwitch cases, FlowFork branches).
 * Embedded ports are intentionally excluded because they represent nested containers.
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
      if (!port.name || port.isBrowsable === false) continue;
      if (port.type === 'Embedded') continue;
      if (!ports.some((p) => p.name === port.name)) {
        ports.push({
          name: port.name,
          displayName: port.displayName || port.name,
          type: 'Flow',
        });
      }
    }
  }

  // Standard non-terminal activities without explicit Flow ports expose a "Done" flow port
  if (
    ports.length === 0 &&
    !descriptor?.isTerminal &&
    activity.type !== 'Elsa.End' &&
    activity.type !== 'Elsa.Finish'
  ) {
    ports.push({ name: 'Done', displayName: 'Done', type: 'Flow' });
  }

  return ports;
}

/* ------------------------------------------------------------------ *
 * Embedded Container & Nested Subflow Introspection
 * ------------------------------------------------------------------ */

export interface EmbeddedSlotInfo {
  slotKey: string;
  slotLabel: string;
  mode: 'flowchart' | 'single' | 'array';
  flowchartId: string;
  flowchartNodeId: string;
  flowchartName: string;
  flowchartCustomProperties?: ElsaActivityCustomProperties;
  flowchartMetadata?: ElsaFlowchartActivity['metadata'];
  activities: ElsaFlowchartActivity[];
  connections: ElsaConnection[];
}

function isActivityLike(val: unknown): val is ElsaFlowchartActivity {
  if (typeof val !== 'object' || val === null || Array.isArray(val)) return false;
  const rec = val as Record<string, unknown>;
  return typeof rec.type === 'string' || typeof rec.Type === 'string' || Array.isArray(rec.activities);
}

function normalizeRawActivity(raw: Record<string, unknown>): ElsaFlowchartActivity {
  const id = String(readCaseField(raw, 'id') ?? createClientId('act'));
  const type = String(readCaseField(raw, 'type') ?? 'Elsa.Activity');
  const nodeId = String(readCaseField(raw, 'nodeId') ?? id);
  const name = readCaseField<string | null>(raw, 'name');
  const version = Number(readCaseField(raw, 'version') ?? 1);
  const customProperties = (readCaseField<ElsaActivityCustomProperties>(raw, 'customProperties') ??
    {}) as ElsaActivityCustomProperties;
  const metadata = (readCaseField<ElsaFlowchartActivity['metadata']>(raw, 'metadata') ??
    {}) as ElsaFlowchartActivity['metadata'];

  const out: ElsaFlowchartActivity = {
    ...(raw as ElsaFlowchartActivity),
    id,
    nodeId,
    name: name ?? null,
    type,
    version,
    customProperties,
    metadata,
  };

  if (Array.isArray(raw.activities) || Array.isArray(raw.Activities)) {
    const rawActs = (readCaseField<unknown[]>(raw, 'activities') ?? []) as Array<Record<string, unknown>>;
    out.activities = rawActs.filter((a) => typeof a === 'object' && a !== null).map(normalizeRawActivity);
  }
  if (Array.isArray(raw.connections) || Array.isArray(raw.Connections)) {
    out.connections = (readCaseField<ElsaConnection[]>(raw, 'connections') ?? []).map((c) => ({ ...c }));
  }

  for (const key of KNOWN_EMBEDDED_PROP_KEYS) {
    const val = readCaseField<unknown>(raw, key);
    if (isActivityLike(val)) {
      const normalizedChild = normalizeRawActivity(val as unknown as Record<string, unknown>);
      out[key] = normalizedChild;
    }
  }

  return out;
}

function createEmbeddedFlowchart(
  parentNodeId: string,
  slotLabel: string,
  existingId?: string,
): ElsaFlowchartRoot {
  const fcId = existingId || createClientId('flow');
  return {
    id: fcId,
    nodeId: `${parentNodeId}:${fcId}`,
    name: slotLabel === 'Body' ? 'Flowchart1' : `${slotLabel}Flowchart`,
    type: 'Elsa.Flowchart',
    version: 1,
    customProperties: {
      canStartWorkflow: false,
      runAsynchronously: false,
      notFoundConnections: [],
    },
    metadata: {},
    activities: [],
    connections: [],
  };
}

export function isContainerActivity(
  activity: ElsaFlowchartActivity,
  descriptor?: ActivityDescriptor,
): boolean {
  if (descriptor?.isContainer) return true;
  if (descriptor?.ports?.some((p) => p.type === 'Embedded')) return true;
  if (KNOWN_CONTAINER_TYPES.has(activity.type)) return true;
  if (Array.isArray(activity.activities)) return true;
  for (const key of KNOWN_EMBEDDED_PROP_KEYS) {
    if (isActivityLike(getActivityProp(activity, key))) return true;
  }
  return false;
}

export function extractEmbeddedSlots(
  activity: ElsaFlowchartActivity,
  descriptor?: ActivityDescriptor,
): EmbeddedSlotInfo[] {
  const slots: EmbeddedSlotInfo[] = [];
  const seenKeys = new Set<string>();

  const pushFlowchartSlot = (
    slotKey: string,
    slotLabel: string,
    fc: ElsaFlowchartActivity,
  ) => {
    seenKeys.add(slotKey.toLowerCase());
    slots.push({
      slotKey,
      slotLabel,
      mode: 'flowchart',
      flowchartId: fc.id,
      flowchartNodeId: fc.nodeId || `${activity.nodeId}:${fc.id}`,
      flowchartName: fc.name || 'Flowchart1',
      flowchartCustomProperties: fc.customProperties,
      flowchartMetadata: fc.metadata,
      activities: Array.isArray(fc.activities) ? fc.activities : [],
      connections: Array.isArray(fc.connections) ? fc.connections : [],
    });
  };

  const pushSingleSlot = (slotKey: string, slotLabel: string, single: ElsaFlowchartActivity) => {
    seenKeys.add(slotKey.toLowerCase());
    slots.push({
      slotKey,
      slotLabel,
      mode: 'single',
      flowchartId: single.id,
      flowchartNodeId: activity.nodeId,
      flowchartName: slotLabel,
      activities: [single],
      connections: [],
    });
  };

  // 1. Inspect Embedded ports declared by ActivityDescriptor
  for (const port of descriptor?.ports ?? []) {
    if (port.type !== 'Embedded' || !port.name) continue;
    const camel = toCamelCase(port.name);
    const pascal = toPascalCase(port.name);
    const slotKey = pascal in activity && !(camel in activity) ? pascal : camel;
    const slotLabel = port.displayName || port.name;
    const raw = activity[slotKey] ?? activity[camel] ?? activity[pascal];

    if (isActivityLike(raw)) {
      if (raw.type === 'Elsa.Flowchart' || Array.isArray(raw.activities)) {
        pushFlowchartSlot(slotKey, slotLabel, raw);
      } else {
        pushSingleSlot(slotKey, slotLabel, raw);
      }
    } else if (Array.isArray(raw)) {
      seenKeys.add(slotKey.toLowerCase());
      slots.push({
        slotKey,
        slotLabel,
        mode: 'array',
        flowchartId: activity.id,
        flowchartNodeId: activity.nodeId,
        flowchartName: slotLabel,
        activities: raw.filter(isActivityLike),
        connections: Array.isArray(activity.connections) ? activity.connections : [],
      });
    } else if (descriptor?.isContainer || KNOWN_CONTAINER_TYPES.has(activity.type)) {
      pushFlowchartSlot(slotKey, slotLabel, createEmbeddedFlowchart(activity.nodeId, slotLabel));
    }
  }

  // 2. Inspect any structural embedded properties present on the activity (works even without descriptors)
  for (const key of KNOWN_EMBEDDED_PROP_KEYS) {
    if (seenKeys.has(key)) continue;
    const raw = getActivityProp(activity, key);
    if (!isActivityLike(raw)) continue;
    const actualKey =
      toPascalCase(key) in activity && !(key in activity) ? toPascalCase(key) : key;
    const label = toPascalCase(key);
    if (raw.type === 'Elsa.Flowchart' || Array.isArray(raw.activities)) {
      pushFlowchartSlot(actualKey, label, raw);
    } else {
      pushSingleSlot(actualKey, label, raw);
    }
  }

  // 3. Direct activities array (e.g., Elsa.Sequence, Elsa.Parallel, nested Elsa.Flowchart)
  if (!seenKeys.has('activities') && Array.isArray(activity.activities)) {
    seenKeys.add('activities');
    slots.push({
      slotKey: 'activities',
      slotLabel: activity.metadata?.displayText || activity.name || 'Activities',
      mode: 'array',
      flowchartId: activity.id,
      flowchartNodeId: activity.nodeId,
      flowchartName: activity.name || 'Sequence',
      activities: activity.activities,
      connections: Array.isArray(activity.connections) ? activity.connections : [],
    });
  }

  // 4. Fallback for known containers with no populated embedded property yet
  if (slots.length === 0 && (descriptor?.isContainer || KNOWN_CONTAINER_TYPES.has(activity.type))) {
    if (activity.type === 'Elsa.If') {
      pushFlowchartSlot('then', 'Then', createEmbeddedFlowchart(activity.nodeId, 'Then'));
      pushFlowchartSlot('else', 'Else', createEmbeddedFlowchart(activity.nodeId, 'Else'));
    } else if (activity.type === 'Elsa.Sequence' || activity.type === 'Elsa.Parallel') {
      slots.push({
        slotKey: 'activities',
        slotLabel: activity.type === 'Elsa.Parallel' ? 'Branches' : 'Steps',
        mode: 'array',
        flowchartId: activity.id,
        flowchartNodeId: activity.nodeId,
        flowchartName: activity.name || 'Sequence',
        activities: [],
        connections: [],
      });
    } else {
      pushFlowchartSlot('body', 'Body', createEmbeddedFlowchart(activity.nodeId, 'Body'));
    }
  }

  return slots;
}

function writeEmbeddedSlot(
  activity: ElsaFlowchartActivity,
  slot: EmbeddedSlotInfo,
  nextActivities: ElsaFlowchartActivity[],
  nextConnections: ElsaConnection[],
): ElsaFlowchartActivity {
  if (slot.mode === 'array') {
    return {
      ...activity,
      [slot.slotKey]: nextActivities,
      ...(activity.type === 'Elsa.Flowchart' ? { connections: nextConnections } : {}),
    };
  }

  if (slot.mode === 'single' && nextActivities.length <= 1 && nextConnections.length === 0) {
    return {
      ...activity,
      [slot.slotKey]: nextActivities[0] ?? null,
    };
  }

  const nextFlowchart: ElsaFlowchartRoot = {
    id: slot.flowchartId || createClientId('flow'),
    nodeId: slot.flowchartNodeId || `${activity.nodeId}:${slot.flowchartId || 'flow'}`,
    name: slot.flowchartName || 'Flowchart1',
    type: 'Elsa.Flowchart',
    version: 1,
    customProperties: slot.flowchartCustomProperties ?? {
      canStartWorkflow: false,
      runAsynchronously: false,
      notFoundConnections: [],
    },
    metadata: slot.flowchartMetadata ?? {},
    activities: nextActivities,
    connections: nextConnections,
  };

  return {
    ...activity,
    [slot.slotKey]: nextFlowchart,
  };
}

/** Flattens all activities across root and arbitrary nested container levels. */
export function flattenActivities(
  activities: ElsaFlowchartActivity[],
  descriptorsMap?: Map<string, ActivityDescriptor>,
): ElsaFlowchartActivity[] {
  const out: ElsaFlowchartActivity[] = [];
  const visit = (list: ElsaFlowchartActivity[]) => {
    for (const act of list) {
      out.push(act);
      const slots = extractEmbeddedSlots(act, descriptorsMap?.get(act.type));
      for (const slot of slots) {
        visit(slot.activities);
      }
    }
  };
  visit(activities);
  return out;
}

/** Finds an activity anywhere in the nested activity tree. */
export function findActivityInTree(
  activities: ElsaFlowchartActivity[],
  targetId: string,
  descriptorsMap?: Map<string, ActivityDescriptor>,
): ElsaFlowchartActivity | null {
  for (const act of activities) {
    if (act.id === targetId) return act;
    const slots = extractEmbeddedSlots(act, descriptorsMap?.get(act.type));
    for (const slot of slots) {
      const found = findActivityInTree(slot.activities, targetId, descriptorsMap);
      if (found) return found;
    }
  }
  return null;
}

/** Immutably updates an activity at any depth in the tree. */
export function updateActivityInTree(
  activities: ElsaFlowchartActivity[],
  updated: ElsaFlowchartActivity,
  descriptorsMap?: Map<string, ActivityDescriptor>,
): ElsaFlowchartActivity[] {
  let changed = false;
  const next = activities.map((act) => {
    if (act.id === updated.id) {
      changed = true;
      return updated;
    }
    const slots = extractEmbeddedSlots(act, descriptorsMap?.get(act.type));
    if (slots.length === 0) return act;
    let curAct = act;
    let slotChanged = false;
    for (const slot of slots) {
      const childUpdated = updateActivityInTree(slot.activities, updated, descriptorsMap);
      if (childUpdated !== slot.activities) {
        slotChanged = true;
        changed = true;
        curAct = writeEmbeddedSlot(curAct, slot, childUpdated, slot.connections);
      }
    }
    return slotChanged ? curAct : act;
  });
  return changed ? next : activities;
}

/** Deletes an activity (and connections attached to it) at any depth in the tree. */
export function deleteActivityInTree(
  activities: ElsaFlowchartActivity[],
  connections: ElsaConnection[],
  targetId: string,
  descriptorsMap?: Map<string, ActivityDescriptor>,
): { activities: ElsaFlowchartActivity[]; connections: ElsaConnection[] } {
  if (activities.some((a) => a.id === targetId)) {
    return {
      activities: activities.filter((a) => a.id !== targetId),
      connections: connections.filter(
        (c) => c.source.activity !== targetId && c.target.activity !== targetId,
      ),
    };
  }

  let changed = false;
  const nextActivities = activities.map((act) => {
    const slots = extractEmbeddedSlots(act, descriptorsMap?.get(act.type));
    if (slots.length === 0) return act;
    let curAct = act;
    let actChanged = false;
    for (const slot of slots) {
      const res = deleteActivityInTree(slot.activities, slot.connections, targetId, descriptorsMap);
      if (res.activities !== slot.activities || res.connections !== slot.connections) {
        actChanged = true;
        changed = true;
        curAct = writeEmbeddedSlot(curAct, slot, res.activities, res.connections);
      }
    }
    return actChanged ? curAct : act;
  });

  return { activities: changed ? nextActivities : activities, connections };
}

/** Deletes a connection from whichever flowchart scope owns it. */
export function deleteEdgeInTree(
  activities: ElsaFlowchartActivity[],
  connections: ElsaConnection[],
  sourceId: string,
  sourcePort: string,
  targetId: string,
  targetPort: string,
  descriptorsMap?: Map<string, ActivityDescriptor>,
): { activities: ElsaFlowchartActivity[]; connections: ElsaConnection[] } {
  const matches = (c: ElsaConnection) =>
    c.source.activity === sourceId &&
    (c.source.port || 'Done') === sourcePort &&
    c.target.activity === targetId &&
    (c.target.port || 'In') === targetPort;

  if (connections.some(matches)) {
    return {
      activities,
      connections: connections.filter((c) => !matches(c)),
    };
  }

  let changed = false;
  const nextActivities = activities.map((act) => {
    const slots = extractEmbeddedSlots(act, descriptorsMap?.get(act.type));
    if (slots.length === 0) return act;
    let curAct = act;
    let actChanged = false;
    for (const slot of slots) {
      const res = deleteEdgeInTree(
        slot.activities,
        slot.connections,
        sourceId,
        sourcePort,
        targetId,
        targetPort,
        descriptorsMap,
      );
      if (res.activities !== slot.activities || res.connections !== slot.connections) {
        actChanged = true;
        changed = true;
        curAct = writeEmbeddedSlot(curAct, slot, res.activities, res.connections);
      }
    }
    return actChanged ? curAct : act;
  });

  return { activities: changed ? nextActivities : activities, connections };
}

/** Adds a connection to the flowchart scope that contains both source and target activities. */
export function addConnectionInTree(
  activities: ElsaFlowchartActivity[],
  connections: ElsaConnection[],
  newConn: ElsaConnection,
  descriptorsMap?: Map<string, ActivityDescriptor>,
): {
  activities: ElsaFlowchartActivity[];
  connections: ElsaConnection[];
  added: boolean;
  crossScope: boolean;
} {
  const hasSourceHere = activities.some((a) => a.id === newConn.source.activity);
  const hasTargetHere = activities.some((a) => a.id === newConn.target.activity);

  if (hasSourceHere && hasTargetHere) {
    const exists = connections.some(
      (c) =>
        c.source.activity === newConn.source.activity &&
        (c.source.port || 'Done') === (newConn.source.port || 'Done') &&
        c.target.activity === newConn.target.activity &&
        (c.target.port || 'In') === (newConn.target.port || 'In'),
    );
    if (exists) {
      return { activities, connections, added: false, crossScope: false };
    }
    return {
      activities,
      connections: [...connections, newConn],
      added: true,
      crossScope: false,
    };
  }

  if (hasSourceHere !== hasTargetHere) {
    return { activities, connections, added: false, crossScope: true };
  }

  let added = false;
  let crossScope = false;
  const nextActivities = activities.map((act) => {
    const slots = extractEmbeddedSlots(act, descriptorsMap?.get(act.type));
    if (slots.length === 0) return act;
    let curAct = act;
    let actChanged = false;
    for (const slot of slots) {
      const res = addConnectionInTree(slot.activities, slot.connections, newConn, descriptorsMap);
      if (res.crossScope) crossScope = true;
      if (res.added) {
        added = true;
        actChanged = true;
        curAct = writeEmbeddedSlot(curAct, slot, res.activities, res.connections);
      }
    }
    return actChanged ? curAct : act;
  });

  return {
    activities: added ? nextActivities : activities,
    connections,
    added,
    crossScope,
  };
}

function makeUniqueActivityName(baseName: string, siblings: ElsaFlowchartActivity[]): string {
  const stripped = (baseName || 'Activity').replace(/\d+$/, '') || 'Activity';
  const existingNames = new Set(siblings.map((a) => a.name).filter(Boolean));
  let counter = 1;
  while (existingNames.has(`${stripped}${counter}`)) {
    counter += 1;
  }
  return `${stripped}${counter}`;
}

function rekeyClonedActivity(
  source: ElsaFlowchartActivity,
  parentFlowchartNodeId: string,
  siblings: ElsaFlowchartActivity[],
  offset: { x: number; y: number },
  descriptorsMap?: Map<string, ActivityDescriptor>,
): ElsaFlowchartActivity {
  const clonedRaw = JSON.parse(JSON.stringify(source)) as ElsaFlowchartActivity;
  const newId = createClientId('act');
  const newNodeId = `${parentFlowchartNodeId}:${newId}`;
  const newName = makeUniqueActivityName(clonedRaw.name || 'Activity', siblings);
  const pos = clonedRaw.metadata?.designer?.position ?? { x: 80, y: 80 };

  let nextAct: ElsaFlowchartActivity = {
    ...clonedRaw,
    id: newId,
    nodeId: newNodeId,
    name: newName,
    metadata: {
      ...clonedRaw.metadata,
      designer: {
        ...clonedRaw.metadata?.designer,
        position: {
          x: Math.round(pos.x + offset.x),
          y: Math.round(pos.y + offset.y),
        },
      },
    },
  };

  // Remap nested embedded containers recursively with fresh IDs and connection mappings
  const slots = extractEmbeddedSlots(nextAct, descriptorsMap?.get(nextAct.type));
  for (const slot of slots) {
    const newFlowchartId = slot.mode === 'flowchart' ? createClientId('flow') : newId;
    const childParentNodeId =
      slot.mode === 'flowchart' ? `${newNodeId}:${newFlowchartId}` : newNodeId;

    const idMap = new Map<string, string>();
    const clonedChildren: ElsaFlowchartActivity[] = [];
    for (const child of slot.activities) {
      const rekeyedChild = rekeyClonedActivity(
        child,
        childParentNodeId,
        clonedChildren,
        { x: 0, y: 0 },
        descriptorsMap,
      );
      idMap.set(child.id, rekeyedChild.id);
      clonedChildren.push(rekeyedChild);
    }

    const remappedConns: ElsaConnection[] = slot.connections
      .filter((c) => idMap.has(c.source.activity) && idMap.has(c.target.activity))
      .map((c) => ({
        ...c,
        source: { ...c.source, activity: idMap.get(c.source.activity) ?? c.source.activity },
        target: { ...c.target, activity: idMap.get(c.target.activity) ?? c.target.activity },
      }));

    nextAct = writeEmbeddedSlot(
      nextAct,
      {
        ...slot,
        flowchartId: newFlowchartId,
        flowchartNodeId: childParentNodeId,
      },
      clonedChildren,
      remappedConns,
    );
  }

  return nextAct;
}

/** Clones an activity (and any nested children) inside its owner container with brand-new IDs. */
export function cloneActivityInTree(
  activities: ElsaFlowchartActivity[],
  targetId: string,
  parentFlowchartNodeId: string,
  descriptorsMap?: Map<string, ActivityDescriptor>,
): { activities: ElsaFlowchartActivity[]; cloned: ElsaFlowchartActivity | null } {
  const target = activities.find((a) => a.id === targetId);
  if (target) {
    const cloned = rekeyClonedActivity(
      target,
      parentFlowchartNodeId,
      activities,
      { x: 48, y: 48 },
      descriptorsMap,
    );
    return {
      activities: [...activities, cloned],
      cloned,
    };
  }

  let clonedResult: ElsaFlowchartActivity | null = null;
  const nextActivities = activities.map((act) => {
    const slots = extractEmbeddedSlots(act, descriptorsMap?.get(act.type));
    if (slots.length === 0) return act;
    let curAct = act;
    for (const slot of slots) {
      const res = cloneActivityInTree(
        slot.activities,
        targetId,
        slot.flowchartNodeId,
        descriptorsMap,
      );
      if (res.cloned) {
        clonedResult = res.cloned;
        curAct = writeEmbeddedSlot(curAct, slot, res.activities, slot.connections);
      }
    }
    return curAct;
  });

  return { activities: clonedResult ? nextActivities : activities, cloned: clonedResult };
}

/** Adds a new activity either at root or inside a nested container slot. */
export function addActivityToTree(
  activities: ElsaFlowchartActivity[],
  descriptor: ActivityDescriptor,
  position: { x: number; y: number },
  rootFlowchartNodeId: string,
  targetContainerId?: string | null,
  targetSlotKey?: string | null,
  descriptorsMap?: Map<string, ActivityDescriptor>,
): { activities: ElsaFlowchartActivity[]; created: ElsaFlowchartActivity } {
  if (!targetContainerId) {
    const created = createActivityFromDescriptor(descriptor, rootFlowchartNodeId, position, activities);
    return { activities: [...activities, created], created };
  }

  let createdActivity: ElsaFlowchartActivity | null = null;

  const insertInto = (list: ElsaFlowchartActivity[]): ElsaFlowchartActivity[] =>
    list.map((act) => {
      if (act.id === targetContainerId) {
        const slots = extractEmbeddedSlots(act, descriptorsMap?.get(act.type));
        const targetSlot =
          (targetSlotKey ? slots.find((s) => s.slotKey === targetSlotKey) : undefined) ?? slots[0];
        if (targetSlot) {
          const created = createActivityFromDescriptor(
            descriptor,
            targetSlot.flowchartNodeId,
            position,
            targetSlot.activities,
          );
          createdActivity = created;
          return writeEmbeddedSlot(
            act,
            targetSlot,
            [...targetSlot.activities, created],
            targetSlot.connections,
          );
        }
      }

      const slots = extractEmbeddedSlots(act, descriptorsMap?.get(act.type));
      if (slots.length === 0) return act;
      let curAct = act;
      let changed = false;
      for (const slot of slots) {
        const nextList = insertInto(slot.activities);
        if (nextList !== slot.activities) {
          changed = true;
          curAct = writeEmbeddedSlot(curAct, slot, nextList, slot.connections);
        }
      }
      return changed ? curAct : act;
    });

  const nextActivities = insertInto(activities);
  if (createdActivity) {
    return { activities: nextActivities, created: createdActivity };
  }

  const fallback = createActivityFromDescriptor(descriptor, rootFlowchartNodeId, position, activities);
  return { activities: [...activities, fallback], created: fallback };
}

/** Synchronizes Variable expression values recursively across all activities. */
export function syncActivitiesVariableRefs(
  activities: ElsaFlowchartActivity[],
  variables: VariableDefinition[],
  descriptorsMap?: Map<string, ActivityDescriptor>,
): ElsaFlowchartActivity[] {
  const varById = new Map(variables.map((v) => [v.id, v]));
  const varByName = new Map(variables.map((v) => [v.name, v]));

  const syncAct = (act: ElsaFlowchartActivity): ElsaFlowchartActivity => {
    let next = { ...act };

    for (const [key, val] of Object.entries(next)) {
      if (isWrappedInputValue(val) && val.expression?.type === 'Variable') {
        const resolved = resolveVariableRef(val.expression.value, val.memoryReference?.id, variables);
        const matched =
          (resolved?.id ? varById.get(resolved.id) : undefined) ??
          (resolved?.name ? varByName.get(resolved.name) : undefined);
        if (matched) {
          next[key] = {
            typeName: val.typeName || matched.typeName || 'Object',
            expression: {
              type: 'Variable',
              value: buildVariableExpressionValue(matched),
            },
          };
        }
      } else if (isVariableObject(val) && val.id && varById.has(val.id)) {
        const matched = varById.get(val.id);
        if (matched) {
          next[key] = buildVariableExpressionValue(matched);
        }
      }
    }

    const slots = extractEmbeddedSlots(next, descriptorsMap?.get(next.type));
    for (const slot of slots) {
      const syncedChildren = slot.activities.map(syncAct);
      next = writeEmbeddedSlot(next, slot, syncedChildren, slot.connections);
    }
    return next;
  };

  return activities.map(syncAct);
}

/** Syncs React Flow node positions and resized group dimensions recursively back into the activity tree. */
export function syncFlowNodesToTree(
  activities: ElsaFlowchartActivity[],
  nodes: ElsaStudioNode[],
  rootFlowchartNodeId: string,
  descriptorsMap?: Map<string, ActivityDescriptor>,
): ElsaFlowchartActivity[] {
  const nodeMap = new Map(nodes.map((n) => [n.id, n]));

  const syncList = (
    list: ElsaFlowchartActivity[],
    parentFlowchartNodeId: string,
  ): ElsaFlowchartActivity[] =>
    list.map((act) => {
      const flowNode = nodeMap.get(act.id);
      const pos = flowNode?.position ?? act.metadata?.designer?.position ?? { x: 80, y: 80 };
      const nodeWidth =
        flowNode?.measured?.width ??
        flowNode?.width ??
        (typeof flowNode?.style?.width === 'number' ? flowNode.style.width : undefined) ??
        act.metadata?.designer?.size?.width;
      const nodeHeight =
        flowNode?.measured?.height ??
        flowNode?.height ??
        (typeof flowNode?.style?.height === 'number' ? flowNode.style.height : undefined) ??
        act.metadata?.designer?.size?.height;

      let nextAct: ElsaFlowchartActivity = {
        ...act,
        nodeId: act.nodeId || `${parentFlowchartNodeId}:${act.id}`,
        metadata: {
          ...act.metadata,
          designer: {
            ...act.metadata?.designer,
            position: { x: Math.round(pos.x), y: Math.round(pos.y) },
            ...(nodeWidth && nodeHeight
              ? { size: { width: Math.round(nodeWidth), height: Math.round(nodeHeight) } }
              : {}),
          },
        },
      };

      const slots = extractEmbeddedSlots(nextAct, descriptorsMap?.get(nextAct.type));
      for (const slot of slots) {
        const syncedChildren = syncList(slot.activities, slot.flowchartNodeId);
        nextAct = writeEmbeddedSlot(nextAct, slot, syncedChildren, slot.connections);
      }

      return nextAct;
    });

  return syncList(activities, rootFlowchartNodeId);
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

  const isGroup =
    Boolean(descriptor.isContainer) ||
    Boolean(descriptor.ports?.some((p) => p.type === 'Embedded')) ||
    KNOWN_CONTAINER_TYPES.has(descriptor.typeName || '');

  const actNodeId = `${flowchartNodeId}:${shortId}`;
  let activity: ElsaFlowchartActivity = {
    id: shortId,
    nodeId: actNodeId,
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
        size: isGroup ? { width: 420, height: 220 } : { width: LEAF_WIDTH, height: 96 },
      },
      displayText: descriptor.displayName || descriptor.name || 'Activity',
    },
  };

  if (isGroup) {
    const embeddedPorts = (descriptor.ports ?? []).filter((p) => p.type === 'Embedded' && p.name);
    if (embeddedPorts.length > 0) {
      for (const port of embeddedPorts) {
        if (!port.name) continue;
        activity = setActivityProp(
          activity,
          port.name,
          createEmbeddedFlowchart(actNodeId, port.displayName || port.name),
        );
      }
    } else if (activity.type === 'Elsa.Sequence' || activity.type === 'Elsa.Parallel') {
      activity.activities = [];
    } else if (activity.type === 'Elsa.If') {
      activity.then = createEmbeddedFlowchart(actNodeId, 'Then');
      activity.else = createEmbeddedFlowchart(actNodeId, 'Else');
    } else {
      activity.body = createEmbeddedFlowchart(actNodeId, 'Body');
    }
  }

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
 * Respects optional per-node dimensions so expanded group containers never overlap siblings.
 */
export function computeTopologicalPositions(
  activities: ElsaFlowchartActivity[],
  connections: ElsaConnection[],
  sizeMap?: Map<string, { width: number; height: number }>,
  padding = { x: 80, y: 80 },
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

  const sortedCols = [...columns.keys()].sort((a, b) => a - b);
  let cursorX = padding.x;

  for (const col of sortedCols) {
    const items = columns.get(col) ?? [];
    let cursorY = padding.y;
    let colMaxWidth = LEAF_WIDTH;

    for (const act of items) {
      const sz = sizeMap?.get(act.id) ?? { width: LEAF_WIDTH, height: LEAF_BASE_HEIGHT };
      positions.set(act.id, { x: Math.round(cursorX), y: Math.round(cursorY) });
      cursorY += sz.height + 36;
      colMaxWidth = Math.max(colMaxWidth, sz.width);
    }
    cursorX += colMaxWidth + 56;
  }

  return positions;
}

/** Bottom-up nested auto-layout across all containers and root activities. */
export function computeNestedAutoLayout(
  activities: ElsaFlowchartActivity[],
  connections: ElsaConnection[],
  descriptorsMap?: Map<string, ActivityDescriptor>,
): ElsaFlowchartActivity[] {
  const layoutList = (
    list: ElsaFlowchartActivity[],
    conns: ElsaConnection[],
    isNested: boolean,
  ): { nextList: ElsaFlowchartActivity[]; sizeMap: Map<string, { width: number; height: number }> } => {
    const sizeMap = new Map<string, { width: number; height: number }>();

    const laidOutChildren = list.map((act) => {
      const desc = descriptorsMap?.get(act.type);
      const slots = extractEmbeddedSlots(act, desc);
      if (slots.length === 0) {
        const ports = resolveActivityOutboundPorts(act, desc);
        sizeMap.set(act.id, {
          width: LEAF_WIDTH,
          height: LEAF_BASE_HEIGHT + Math.max(0, ports.length - 1) * 24,
        });
        return act;
      }

      let curAct = act;
      let maxSlotW = MIN_GROUP_WIDTH - GROUP_PAD_X * 2;
      let totalSlotsH = 0;

      if (slots.length === 1) {
        const slot = slots[0];
        const inner = layoutList(slot.activities, slot.connections, true);
        curAct = writeEmbeddedSlot(curAct, slot, inner.nextList, slot.connections);
        const bounds = computeBoundingBox(inner.nextList, inner.sizeMap);
        const groupW = Math.max(MIN_GROUP_WIDTH, bounds.maxRight + GROUP_PAD_X);
        const groupH = Math.max(MIN_GROUP_HEIGHT, bounds.maxBottom + GROUP_PAD_BOTTOM);
        sizeMap.set(act.id, { width: groupW, height: groupH });
        return {
          ...curAct,
          metadata: {
            ...curAct.metadata,
            designer: {
              ...curAct.metadata?.designer,
              size: { width: groupW, height: groupH },
            },
          },
        };
      }

      for (const slot of slots) {
        const inner = layoutList(slot.activities, slot.connections, true);
        curAct = writeEmbeddedSlot(curAct, slot, inner.nextList, slot.connections);
        const bounds = computeBoundingBox(inner.nextList, inner.sizeMap);
        maxSlotW = Math.max(maxSlotW, bounds.maxRight + GROUP_PAD_X);
        totalSlotsH += Math.max(160, bounds.maxBottom + GROUP_PAD_BOTTOM) + 20;
      }

      const groupW = Math.max(MIN_GROUP_WIDTH, maxSlotW + GROUP_PAD_X * 2);
      const groupH = Math.max(MIN_GROUP_HEIGHT, GROUP_PAD_TOP + totalSlotsH + GROUP_PAD_BOTTOM);
      sizeMap.set(act.id, { width: groupW, height: groupH });
      return {
        ...curAct,
        metadata: {
          ...curAct.metadata,
          designer: {
            ...curAct.metadata?.designer,
            size: { width: groupW, height: groupH },
          },
        },
      };
    });

    const padding = isNested ? { x: GROUP_PAD_X, y: GROUP_PAD_TOP } : { x: 80, y: 80 };
    const positions = computeTopologicalPositions(laidOutChildren, conns, sizeMap, padding);

    const positioned = laidOutChildren.map((act) => {
      const pos = positions.get(act.id);
      if (!pos) return act;
      return {
        ...act,
        metadata: {
          ...act.metadata,
          designer: {
            ...act.metadata?.designer,
            position: pos,
          },
        },
      };
    });

    return { nextList: positioned, sizeMap };
  };

  return layoutList(activities, connections, false).nextList;
}

function computeBoundingBox(
  activities: ElsaFlowchartActivity[],
  sizeMap: Map<string, { width: number; height: number }>,
): { maxRight: number; maxBottom: number } {
  let maxRight = 0;
  let maxBottom = 0;
  for (const act of activities) {
    const pos = act.metadata?.designer?.position ?? { x: GROUP_PAD_X, y: GROUP_PAD_TOP };
    const sz = sizeMap.get(act.id) ?? { width: LEAF_WIDTH, height: LEAF_BASE_HEIGHT };
    maxRight = Math.max(maxRight, pos.x + sz.width);
    maxBottom = Math.max(maxBottom, pos.y + sz.height);
  }
  return { maxRight, maxBottom };
}

export function createEmptyDraftState(definitionId?: string): WorkflowStudioDraftState {
  const defId = definitionId && definitionId !== 'new' ? definitionId : createClientId('wf');
  const startId = createClientId('act');
  const rootId = 'flowchart';
  const flowchartNodeId = `${defId}:${rootId}`;

  return {
    definitionId: defId,
    id: createClientId('ver'),
    version: 1,
    toolVersion: '3.0.0',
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
    rootId,
    rootNodeId: flowchartNodeId,
    rootName: 'Flowchart1',
    rootCustomProperties: {
      notFoundConnections: [],
      canStartWorkflow: false,
      runAsynchronously: false,
    },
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

/** Normalizes camelCase or PascalCase Elsa WorkflowDefinitionModel payloads. */
export function normalizeWorkflowDefinitionModel(rawInput: unknown): LinkedWorkflowDefinitionModel {
  const raw = (rawInput ?? {}) as Record<string, unknown>;
  const rootRaw = readCaseField<Record<string, unknown> | null>(raw, 'root');
  const optionsRaw = readCaseField<Record<string, unknown> | null>(raw, 'options');
  const variablesRaw = readCaseField<VariableDefinition[] | null>(raw, 'variables');

  const normalizedRoot = rootRaw ? normalizeRawActivity(rootRaw) : null;

  return {
    links: readCaseField<LinkedWorkflowDefinitionModel['links']>(raw, 'links') ?? null,
    id: readCaseField<string>(raw, 'id'),
    definitionId: readCaseField<string>(raw, 'definitionId'),
    tenantId: readCaseField<string | null>(raw, 'tenantId') ?? null,
    name: readCaseField<string | null>(raw, 'name') ?? null,
    description: readCaseField<string | null>(raw, 'description') ?? null,
    createdAt: readCaseField<string>(raw, 'createdAt'),
    version: readCaseField<number | string>(raw, 'version'),
    toolVersion: readCaseField<string | null>(raw, 'toolVersion') ?? '3.0.0',
    variables: Array.isArray(variablesRaw) ? variablesRaw : [],
    inputs: readCaseField<LinkedWorkflowDefinitionModel['inputs']>(raw, 'inputs') ?? [],
    outputs: readCaseField<LinkedWorkflowDefinitionModel['outputs']>(raw, 'outputs') ?? [],
    outcomes: readCaseField<string[] | null>(raw, 'outcomes') ?? [],
    customProperties: readCaseField<object | null>(raw, 'customProperties') ?? {},
    isReadonly: Boolean(readCaseField<boolean>(raw, 'isReadonly')),
    isSystem: Boolean(readCaseField<boolean>(raw, 'isSystem')),
    isLatest: Boolean(readCaseField<boolean>(raw, 'isLatest')),
    isPublished: Boolean(readCaseField<boolean>(raw, 'isPublished')),
    usableAsActivity: readCaseField<boolean | null>(raw, 'usableAsActivity') ?? null,
    options: optionsRaw
      ? {
          activationStrategyType:
            readCaseField<string | null>(optionsRaw, 'activationStrategyType') ?? null,
          incidentStrategyType:
            readCaseField<string | null>(optionsRaw, 'incidentStrategyType') ?? null,
          commitStrategyName:
            readCaseField<string | null>(optionsRaw, 'commitStrategyName') ?? null,
          usableAsActivity: readCaseField<boolean | null>(optionsRaw, 'usableAsActivity') ?? null,
          autoUpdateConsumingWorkflows: Boolean(
            readCaseField<boolean>(optionsRaw, 'autoUpdateConsumingWorkflows'),
          ),
          activityCategory: readCaseField<string | null>(optionsRaw, 'activityCategory') ?? null,
        }
      : null,
    root: normalizedRoot,
  };
}

export function extractFlowchartRoot(model: LinkedWorkflowDefinitionModel): {
  rootId: string;
  rootNodeId: string;
  rootName: string;
  rootCustomProperties: ElsaActivityCustomProperties;
  activities: ElsaFlowchartActivity[];
  connections: ElsaConnection[];
} {
  const normalized = normalizeWorkflowDefinitionModel(model);
  const root = normalized.root as ElsaFlowchartRoot | null | undefined;
  const fallbackDefId = normalized.definitionId || 'wf';

  if (!root) {
    return {
      rootId: 'flowchart',
      rootNodeId: `${fallbackDefId}:flowchart`,
      rootName: 'Flowchart1',
      rootCustomProperties: { notFoundConnections: [], canStartWorkflow: false, runAsynchronously: false },
      activities: [],
      connections: [],
    };
  }

  if (Array.isArray(root.activities)) {
    return {
      rootId: root.id || 'flowchart',
      rootNodeId: root.nodeId || `${fallbackDefId}:${root.id || 'flowchart'}`,
      rootName: root.name || 'Flowchart1',
      rootCustomProperties: root.customProperties ?? {
        notFoundConnections: [],
        canStartWorkflow: false,
        runAsynchronously: false,
      },
      activities: root.activities,
      connections: Array.isArray(root.connections) ? root.connections : [],
    };
  }

  if (root.id && root.type) {
    return {
      rootId: 'flowchart',
      rootNodeId: `${fallbackDefId}:flowchart`,
      rootName: 'Flowchart1',
      rootCustomProperties: { notFoundConnections: [], canStartWorkflow: false, runAsynchronously: false },
      activities: [root],
      connections: [],
    };
  }

  return {
    rootId: 'flowchart',
    rootNodeId: `${fallbackDefId}:flowchart`,
    rootName: 'Flowchart1',
    rootCustomProperties: { notFoundConnections: [], canStartWorkflow: false, runAsynchronously: false },
    activities: [],
    connections: [],
  };
}

function normalizeScopePositions(
  activities: ElsaFlowchartActivity[],
  connections: ElsaConnection[],
  isNested: boolean,
): ElsaFlowchartActivity[] {
  if (activities.length === 0) return [];
  const needsAutoLayout =
    activities.length > 1 &&
    activities.every((a) => {
      const pos = a.metadata?.designer?.position;
      return !pos || (pos.x === 0 && pos.y === 0);
    });

  const autoPositions = needsAutoLayout
    ? computeTopologicalPositions(
        activities,
        connections,
        undefined,
        isNested ? { x: GROUP_PAD_X, y: GROUP_PAD_TOP } : { x: 80, y: 80 },
      )
    : null;

  return activities.map((act, index) => {
    const pos = act.metadata?.designer?.position;
    const resolvedPos =
      pos && (pos.x !== 0 || pos.y !== 0)
        ? pos
        : (autoPositions?.get(act.id) ?? {
            x: (isNested ? GROUP_PAD_X : 100) + index * 290,
            y: isNested ? GROUP_PAD_TOP : 180,
          });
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
}

function normalizeActivitiesTree(
  activities: ElsaFlowchartActivity[],
  connections: ElsaConnection[],
  isNested: boolean,
): ElsaFlowchartActivity[] {
  const positioned = normalizeScopePositions(activities, connections, isNested);
  return positioned.map((act) => {
    const slots = extractEmbeddedSlots(act);
    if (slots.length === 0) return act;
    let nextAct = act;
    for (const slot of slots) {
      const normalizedChildren = normalizeActivitiesTree(slot.activities, slot.connections, true);
      nextAct = writeEmbeddedSlot(nextAct, slot, normalizedChildren, slot.connections);
    }
    return nextAct;
  });
}

export function modelToDraftState(
  rawModel: LinkedWorkflowDefinitionModel,
  labelIds: string[] = [],
): WorkflowStudioDraftState {
  const model = normalizeWorkflowDefinitionModel(rawModel);
  const { rootId, rootNodeId, rootName, rootCustomProperties, activities, connections } =
    extractFlowchartRoot(model);
  const normalizedActivities = normalizeActivitiesTree(activities, connections, false);

  const activationRaw = model.options?.activationStrategyType;
  const incidentRaw = model.options?.incidentStrategyType;

  return {
    definitionId: model.definitionId || createClientId('wf'),
    id: model.id || createClientId('ver'),
    version: Number(model.version ?? 1),
    toolVersion: model.toolVersion || '3.0.0',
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
    rootId,
    rootNodeId,
    rootName,
    rootCustomProperties,
    activities: normalizedActivities,
    connections: connections.map((c) => ({ ...c })),
  };
}

/**
 * Resolves sibling bounding-box overlaps caused by collapsed Elsa containers expanding
 * into LabeledGroupNodes, while preserving relative ordering and explicit non-overlapping positions.
 */
function resolveSiblingOverlaps(
  items: Array<{ id: string; x: number; y: number; width: number; height: number }>,
  minX: number,
  minY: number,
): Map<string, { x: number; y: number }> {
  const posMap = new Map<string, { x: number; y: number }>();
  if (items.length === 0) return posMap;

  let shiftX = 0;
  let shiftY = 0;
  const rawMinX = Math.min(...items.map((i) => i.x));
  const rawMinY = Math.min(...items.map((i) => i.y));
  if (rawMinX < Math.min(minX, 12)) shiftX = minX - rawMinX;
  if (rawMinY < Math.min(minY, 48)) shiftY = minY - rawMinY;

  const placed = items
    .map((item) => ({
      ...item,
      x: Math.round(item.x + shiftX),
      y: Math.round(item.y + shiftY),
    }))
    .sort((a, b) => a.x - b.x || a.y - b.y);

  const GAP = 40;
  for (let i = 0; i < placed.length; i += 1) {
    const cur = placed[i];
    for (let j = 0; j < i; j += 1) {
      const prev = placed[j];
      const overlapX = cur.x < prev.x + prev.width + GAP && cur.x + cur.width + GAP > prev.x;
      const overlapY = cur.y < prev.y + prev.height + GAP && cur.y + cur.height + GAP > prev.y;
      if (overlapX && overlapY) {
        cur.x = Math.round(prev.x + prev.width + GAP);
      }
    }
    posMap.set(cur.id, { x: cur.x, y: cur.y });
  }

  return posMap;
}

export function draftStateToReactFlow(
  draft: WorkflowStudioDraftState,
  descriptorsMap: Map<string, ActivityDescriptor>,
  handlers?: {
    readOnly?: boolean;
    collapsedGroupIds?: Set<string>;
    onToggleCollapse?: (nodeId: string) => void;
    onDeleteNode?: (nodeId: string) => void;
    onCloneNode?: (nodeId: string) => void;
    onDeleteEdge?: (edgeId: string) => void;
    onResizeGroup?: (nodeId: string, size: { width: number; height: number }) => void;
    telemetryMap?: Map<string, NodeExecutionTelemetry>;
  },
): {
  nodes: ElsaStudioNode[];
  edges: Edge<ElsaFlowEdgeData>[];
} {
  const nodes: ElsaStudioNode[] = [];
  const edges: Edge<ElsaFlowEdgeData>[] = [];

  const buildScope = (
    activities: ElsaFlowchartActivity[],
    connections: ElsaConnection[],
    parentId: string | undefined,
    depth: number,
  ): { width: number; height: number } => {
    const isNested = Boolean(parentId);
    const padX = isNested ? GROUP_PAD_X : 60;
    const padTop = isNested ? GROUP_PAD_TOP : 40;

    // 1. Recursively lay out each child first (bottom-up) so group dimensions are exact
    interface PreparedNode {
      activity: ElsaFlowchartActivity;
      descriptor?: ActivityDescriptor;
      outboundPorts: ResolvedPortDefinition[];
      isGroup: boolean;
      isCollapsed: boolean;
      slots: EmbeddedSlotInfo[];
      width: number;
      height: number;
      childNodes: ElsaStudioNode[];
      childEdges: Edge<ElsaFlowEdgeData>[];
    }

    const prepared: PreparedNode[] = activities.map((activity, idx) => {
      const descriptor = descriptorsMap.get(activity.type);
      const outboundPorts = resolveActivityOutboundPorts(activity, descriptor);
      const slots = extractEmbeddedSlots(activity, descriptor);
      const isGroup = isContainerActivity(activity, descriptor) || slots.length > 0;
      const isCollapsed = Boolean(isGroup && handlers?.collapsedGroupIds?.has(activity.id));

      if (!isGroup) {
        const leafHeight = LEAF_BASE_HEIGHT + Math.max(0, outboundPorts.length - 1) * 24;
        return {
          activity,
          descriptor,
          outboundPorts,
          isGroup: false,
          isCollapsed: false,
          slots: [],
          width: LEAF_WIDTH,
          height: leafHeight,
          childNodes: [],
          childEdges: [],
        };
      }

      if (isCollapsed) {
        return {
          activity,
          descriptor,
          outboundPorts,
          isGroup: true,
          isCollapsed: true,
          slots,
          width: COLLAPSED_GROUP_WIDTH,
          height: COLLAPSED_GROUP_HEIGHT,
          childNodes: [],
          childEdges: [],
        };
      }

      const storedW = Number(activity.metadata?.designer?.size?.width ?? 0);
      const storedH = Number(activity.metadata?.designer?.size?.height ?? 0);
      const localNodes: ElsaStudioNode[] = [];
      const localEdges: Edge<ElsaFlowEdgeData>[] = [];

      // Collect inner children into local buffers by temporarily swapping nodes/edges
      const prevLenNodes = nodes.length;
      const prevLenEdges = edges.length;

      let requiredW = MIN_GROUP_WIDTH;
      let requiredH = MIN_GROUP_HEIGHT;

      if (slots.length <= 1) {
        const singleSlot = slots[0];
        if (singleSlot && singleSlot.activities.length > 0) {
          const innerBounds = buildScope(
            singleSlot.activities,
            singleSlot.connections,
            activity.id,
            depth + 1,
          );
          requiredW = Math.max(MIN_GROUP_WIDTH, innerBounds.width);
          requiredH = Math.max(MIN_GROUP_HEIGHT, innerBounds.height);
        }
      } else {
        let slotCursorY = SLOT_HEADER_TOP;
        let maxInnerW = MIN_GROUP_WIDTH - GROUP_PAD_X * 2;
        const slotPrepared: Array<{
          slotNodeId: string;
          slot: EmbeddedSlotInfo;
          slotW: number;
          slotH: number;
          y: number;
          innerNodes: ElsaStudioNode[];
          innerEdges: Edge<ElsaFlowEdgeData>[];
        }> = [];

        for (const slot of slots) {
          const slotNodeId = `${activity.id}::slot::${slot.slotKey}`;
          const snapNodesLen = nodes.length;
          const snapEdgesLen = edges.length;

          const innerBounds =
            slot.activities.length > 0
              ? buildScope(slot.activities, slot.connections, slotNodeId, depth + 2)
              : { width: MIN_GROUP_WIDTH - GROUP_PAD_X * 2, height: 150 };

          const innerNodes = nodes.splice(snapNodesLen);
          const innerEdges = edges.splice(snapEdgesLen);

          const slotW = Math.max(MIN_GROUP_WIDTH - GROUP_PAD_X * 2, innerBounds.width);
          const slotH = Math.max(150, innerBounds.height);
          maxInnerW = Math.max(maxInnerW, slotW);

          slotPrepared.push({
            slotNodeId,
            slot,
            slotW,
            slotH,
            y: slotCursorY,
            innerNodes,
            innerEdges,
          });
          slotCursorY += slotH + 16;
        }

        for (const sp of slotPrepared) {
          const slotGroupData: ElsaGroupNodeData = {
            activity,
            descriptor,
            outboundPorts: [],
            variables: draft.variables,
            readOnly: handlers?.readOnly,
            isSlot: true,
            slotKey: sp.slot.slotKey,
            slotLabel: sp.slot.slotLabel,
            ownerActivityId: activity.id,
            childCount: sp.slot.activities.length,
          };
          localNodes.push({
            id: sp.slotNodeId,
            type: 'labeledGroup',
            parentId: activity.id,
            extent: 'parent',
            draggable: false,
            selectable: false,
            position: { x: GROUP_PAD_X, y: sp.y },
            width: maxInnerW,
            height: sp.slotH,
            zIndex: (depth + 1) * 2,
            style: { width: maxInnerW, height: sp.slotH },
            data: slotGroupData,
          });
          localNodes.push(...sp.innerNodes);
          localEdges.push(...sp.innerEdges);
        }

        requiredW = Math.max(MIN_GROUP_WIDTH, maxInnerW + GROUP_PAD_X * 2);
        requiredH = Math.max(MIN_GROUP_HEIGHT, slotCursorY + GROUP_PAD_BOTTOM);
      }

      if (slots.length <= 1) {
        localNodes.push(...nodes.splice(prevLenNodes));
        localEdges.push(...edges.splice(prevLenEdges));
      }

      const finalW = Math.max(requiredW, storedW >= MIN_GROUP_WIDTH ? storedW : 0);
      const finalH = Math.max(requiredH, storedH >= MIN_GROUP_HEIGHT ? storedH : 0);

      void idx;
      return {
        activity,
        descriptor,
        outboundPorts,
        isGroup: true,
        isCollapsed: false,
        slots,
        width: finalW,
        height: finalH,
        childNodes: localNodes,
        childEdges: localEdges,
      };
    });

    // 2. Resolve any sibling overlaps caused by expanded containers
    const overlapInput = prepared.map((p, idx) => {
      const pos = p.activity.metadata?.designer?.position ?? {
        x: padX + idx * 300,
        y: padTop,
      };
      return {
        id: p.activity.id,
        x: pos.x,
        y: pos.y,
        width: p.width,
        height: p.height,
      };
    });

    const resolvedPositions = resolveSiblingOverlaps(overlapInput, padX, padTop);

    // 3. Emit parent nodes BEFORE children so React Flow subflows link reliably
    let maxRight = padX;
    let maxBottom = padTop;

    for (const p of prepared) {
      const pos = resolvedPositions.get(p.activity.id) ?? { x: padX, y: padTop };
      maxRight = Math.max(maxRight, pos.x + p.width);
      maxBottom = Math.max(maxBottom, pos.y + p.height);
      const execution = handlers?.telemetryMap?.get(p.activity.id);

      if (p.isGroup) {
        const totalChildren = p.slots.reduce((acc, s) => acc + s.activities.length, 0);
        const groupData: ElsaGroupNodeData = {
          activity: p.activity,
          descriptor: p.descriptor,
          outboundPorts: p.outboundPorts,
          variables: draft.variables,
          execution,
          readOnly: handlers?.readOnly,
          isSlot: false,
          slotKey: p.slots[0]?.slotKey,
          slotLabel: p.slots[0]?.slotLabel,
          childCount: totalChildren,
          collapsed: p.isCollapsed,
          onToggleCollapse: handlers?.onToggleCollapse,
          onDeleteNode: handlers?.onDeleteNode,
          onCloneNode: handlers?.onCloneNode,
          onResizeGroup: handlers?.onResizeGroup,
        };

        nodes.push({
          id: p.activity.id,
          type: 'labeledGroup',
          ...(parentId ? { parentId, extent: 'parent' as const } : {}),
          position: pos,
          width: p.width,
          height: p.height,
          zIndex: depth * 2,
          style: { width: p.width, height: p.height },
          data: groupData,
        });
        nodes.push(...p.childNodes);
        edges.push(...p.childEdges);
      } else {
        const leafData: ElsaFlowNodeData = {
          activity: p.activity,
          descriptor: p.descriptor,
          outboundPorts: p.outboundPorts,
          variables: draft.variables,
          execution,
          readOnly: handlers?.readOnly,
          onDeleteNode: handlers?.onDeleteNode,
          onCloneNode: handlers?.onCloneNode,
        };

        nodes.push({
          id: p.activity.id,
          type: 'elsaActivity',
          ...(parentId ? { parentId, extent: 'parent' as const } : {}),
          position: pos,
          zIndex: depth * 2 + 10,
          data: leafData,
        });
      }
    }

    // 4. Emit connections for this scope
    connections.forEach((conn, index) => {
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

      edges.push({
        id: `edge:${conn.source.activity}:${sourcePort}->${conn.target.activity}:${targetPort}:${depth}:${index}`,
        type: 'elsaConnection',
        source: conn.source.activity,
        sourceHandle: sourcePort,
        target: conn.target.activity,
        targetHandle: targetPort,
        zIndex: depth * 2 + 5,
        animated: Boolean(targetTelemetry?.status === 'Running'),
        data: {
          sourcePort,
          targetPort,
          readOnly: handlers?.readOnly,
          isExecuted,
          onDeleteEdge: handlers?.onDeleteEdge,
        },
      });
    });

    return {
      width: maxRight + GROUP_PAD_X,
      height: maxBottom + GROUP_PAD_BOTTOM,
    };
  };

  buildScope(draft.activities, draft.connections, undefined, 0);

  return { nodes, edges };
}

export function buildSaveWorkflowRequest(
  draft: WorkflowStudioDraftState,
  nodes: ElsaStudioNode[],
  edges: Edge<ElsaFlowEdgeData>[],
  publish: boolean,
  targetVersionOverride?: { id?: string; version?: number },
): SaveWorkflowDefinitionRequest {
  const rootFlowchartNodeId = draft.rootNodeId || `${draft.definitionId}:${draft.rootId || 'flowchart'}`;
  const syncedPositions = syncFlowNodesToTree(draft.activities, nodes, rootFlowchartNodeId);
  const serializedActivities = syncActivitiesVariableRefs(syncedPositions, draft.variables);

  // Root-level edges belong to Root.connections; nested edges live inside their container flowcharts
  const rootActivityIds = new Set(serializedActivities.map((a) => a.id));
  const serializedRootConnections: ElsaConnection[] = edges
    .filter((edge) => rootActivityIds.has(edge.source) && rootActivityIds.has(edge.target))
    .map((edge) => ({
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
    id: draft.rootId || 'flowchart',
    nodeId: rootFlowchartNodeId,
    name: draft.rootName || 'Flowchart1',
    type: 'Elsa.Flowchart',
    version: 1,
    customProperties: draft.rootCustomProperties ?? {
      notFoundConnections: [],
      canStartWorkflow: false,
      runAsynchronously: false,
    },
    metadata: {},
    activities: serializedActivities,
    connections: nodes.length > 0 ? serializedRootConnections : draft.connections,
  };

  return {
    publish,
    model: {
      id: targetVersionOverride?.id ?? draft.id,
      definitionId: draft.definitionId,
      name: draft.name.trim() || 'Untitled Workflow',
      description: draft.description.trim() || null,
      version: targetVersionOverride?.version ?? draft.version,
      toolVersion: draft.toolVersion || '3.0.0',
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
 * WorkflowExecutionLogRecord entries back to each flowchart node ID (including nested nodes).
 */
export function buildNodeTelemetryMap(
  activities: ElsaFlowchartActivity[],
  summaries: ActivityExecutionRecordSummary[],
  executions: ActivityExecutionRecord[],
  journal: WorkflowExecutionLogRecord[],
): Map<string, NodeExecutionTelemetry> {
  const map = new Map<string, NodeExecutionTelemetry>();
  const allActivities = flattenActivities(activities);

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

  for (const act of allActivities) {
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
