import { z } from 'zod';
import type {
  ElsaConnection,
  ElsaWorkflowKind,
  WorkflowExecutionVersionOption,
} from '@/modules/workflows/types/elsa.types';

/* ------------------------------------------------------------------ *
 * Elsa 3.9 Wire Constants & TypeJsonConverter Aliases
 * Grounded in Elsa.Common.Serialization.SerializationTypeOptions &
 * Elsa.Workflows.Features.WorkflowsFeature (elsa-core@3.9.0)
 * ------------------------------------------------------------------ */

export const ELSA_KNOWN_TYPE_ALIASES = {
  Int16: 'System.Int16',
  Int32: 'System.Int32',
  Int64: 'System.Int64',
  Long: 'System.Int64',
  Single: 'System.Single',
  Object: 'System.Object',
  String: 'System.String',
  Boolean: 'System.Boolean',
  Decimal: 'System.Decimal',
  Double: 'System.Double',
  ByteArray: 'System.Byte[]',
  Guid: 'System.Guid',
  DateTime: 'System.DateTime',
  DateTimeOffset: 'System.DateTimeOffset',
  TimeSpan: 'System.TimeSpan',
  Stream: 'System.IO.Stream',
  JSON: 'System.Dynamic.ExpandoObject',
  JsonElement: 'System.Text.Json.JsonElement',
  JsonNode: 'System.Text.Json.Nodes.JsonNode',
  JsonObject: 'System.Text.Json.Nodes.JsonObject',
  JsonArray: 'System.Text.Json.Nodes.JsonArray',
  StringDictionary: 'System.Collections.Generic.IDictionary<string, string>',
  ObjectDictionary: 'System.Collections.Generic.IDictionary<string, object>',
  StringMap: 'System.Collections.Generic.Dictionary<string, string>',
  ObjectMap: 'System.Collections.Generic.Dictionary<string, object>',
} as const;

export const ELSA_STORAGE_DRIVER_ALIASES = {
  workflowInstance: 'WorkflowInstanceStorageDriver',
  legacyWorkflow: 'WorkflowStorageDriver',
  memory: 'MemoryStorageDriver',
} as const;

export const ELSA_STORAGE_DRIVER_ASSEMBLY_NAMES = {
  workflowInstance: 'Elsa.Workflows.WorkflowInstanceStorageDriver, Elsa.Workflows.Core',
  legacyWorkflow: 'Elsa.Workflows.WorkflowStorageDriver, Elsa.Workflows.Core',
  memory: 'Elsa.Workflows.MemoryStorageDriver, Elsa.Workflows.Core',
} as const;

export const ELSA_PERSISTABLE_INPUT_DRIVERS = new Set<string>([
  'workflowinstancestoragedriver',
  'workflowstoragedriver',
]);

export const ELSA_STRATEGY_TYPE_ALIASES = {
  activation: ['AllowAlwaysStrategy'] as const,
  incident: ['ContinueWithIncidentsStrategy', 'FaultStrategy'] as const,
  flowJoin: ['FlowJoinMode'] as const,
} as const;

export const ELSA_VERSION_OPTION_KEYWORDS = [
  'Published',
  'Latest',
  'LatestOrPublished',
  'Draft',
  'AllVersions',
  'LatestAndPublished',
] as const;

export type ElsaVersionOptionKeyword = (typeof ELSA_VERSION_OPTION_KEYWORDS)[number];

export const ELSA_RESPONSE_HEADERS = {
  workflowInstanceId: 'x-elsa-workflow-instance-id',
  cannotStart: 'x-elsa-workflow-cannot-start',
  isElsaResponse: 'x-elsa-response',
} as const;

export const ELSA_EXPRESSION_SYNTAXES = [
  'Literal',
  'Object',
  'Json',
  'Delegate',
  'Variable',
  'Input',
  'JavaScript',
  'Liquid',
] as const;

/* ------------------------------------------------------------------ *
 * Case-Insensitive Serialization & Identity Primitives
 * Matches ASP.NET Core / Elsa System.Text.Json SerializerDefaults
 * ------------------------------------------------------------------ */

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
export function readCaseField<T = unknown>(obj: Record<string, unknown>, key: string): T | undefined {
  if (key in obj && obj[key] !== undefined) return obj[key] as T;
  const camel = toCamelCase(key);
  if (camel in obj && obj[camel] !== undefined) return obj[camel] as T;
  const pascal = toPascalCase(key);
  if (pascal in obj && obj[pascal] !== undefined) return obj[pascal] as T;
  return undefined;
}

export function readStringArrayField(
  obj: Record<string, unknown> | null | undefined,
  key: string,
): string[] {
  if (!obj || typeof obj !== 'object') return [];
  const raw = readCaseField<unknown>(obj, key);
  if (!Array.isArray(raw)) return [];
  return raw
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter((item) => item.length > 0);
}

export function stripCaseKeys<T extends Record<string, unknown>>(obj: T, keys: readonly string[]): T {
  const next = { ...obj };
  for (const key of keys) {
    delete next[key];
    delete next[toCamelCase(key)];
    delete next[toPascalCase(key)];
  }
  return next;
}

export function readTypeString(val: unknown, fallback = 'String'): string {
  if (typeof val === 'string' && val.trim()) return val.trim();
  if (val && typeof val === 'object') {
    const rec = val as Record<string, unknown>;
    const candidate = readCaseField<unknown>(rec, 'typeName') ?? readCaseField<unknown>(rec, 'name');
    if (typeof candidate === 'string' && candidate.trim()) return candidate.trim();
  }
  return fallback;
}

export function readEnvelopeField<T>(
  rec: Record<string, unknown> | undefined,
  camel: string,
  pascal: string,
): T | undefined {
  if (!rec) return undefined;
  return (rec[camel] !== undefined ? rec[camel] : rec[pascal]) as T | undefined;
}

export function toRecordOrNull(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** Normalizes a single Flowchart connection from PascalCase (`Source.Activity`) or camelCase wire JSON. */
export function normalizeElsaConnection(raw: unknown): ElsaConnection | null {
  const rec = toRecordOrNull(raw);
  if (!rec) return null;
  const sourceRec = toRecordOrNull(readCaseField<unknown>(rec, 'source'));
  const targetRec = toRecordOrNull(readCaseField<unknown>(rec, 'target'));
  if (!sourceRec || !targetRec) return null;

  const sourceActivity = String(readCaseField<unknown>(sourceRec, 'activity') ?? '').trim();
  const targetActivity = String(readCaseField<unknown>(targetRec, 'activity') ?? '').trim();
  if (!sourceActivity || !targetActivity) return null;

  const sourcePortRaw = readCaseField<unknown>(sourceRec, 'port');
  const targetPortRaw = readCaseField<unknown>(targetRec, 'port');
  const verticesRaw = readCaseField<unknown>(rec, 'vertices');
  const vertices = Array.isArray(verticesRaw)
    ? verticesRaw
        .map((v) => {
          const vRec = toRecordOrNull(v);
          if (!vRec) return null;
          const x = Number(readCaseField<unknown>(vRec, 'x') ?? 0);
          const y = Number(readCaseField<unknown>(vRec, 'y') ?? 0);
          return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
        })
        .filter((v): v is { x: number; y: number } => v !== null)
    : [];

  return {
    source: {
      activity: sourceActivity,
      ...(typeof sourcePortRaw === 'string' && sourcePortRaw.trim()
        ? { port: sourcePortRaw.trim() }
        : {}),
    },
    target: {
      activity: targetActivity,
      ...(typeof targetPortRaw === 'string' && targetPortRaw.trim()
        ? { port: targetPortRaw.trim() }
        : {}),
    },
    vertices,
  };
}

/**
 * Normalizes `VersionOptions` to match Elsa 3.9 `VersionOptionsJsonConverter`:
 * accepts keywords (`Published`, `Latest`, `LatestOrPublished`, `Draft`, `AllVersions`, `LatestAndPublished`)
 * or positive integers, and collapses accidental `{ isLatest: true }` style objects cleanly.
 */
export function normalizeElsaVersionOptions(
  raw: unknown,
  fallback: WorkflowExecutionVersionOption | ElsaVersionOptionKeyword = 'Latest',
): string {
  if (typeof raw === 'number' && Number.isInteger(raw) && raw > 0) {
    return String(raw);
  }
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (!trimmed) return fallback;
    if (/^\d+$/.test(trimmed)) return trimmed;
    const matched = ELSA_VERSION_OPTION_KEYWORDS.find(
      (kw) => kw.toLowerCase() === trimmed.toLowerCase(),
    );
    return matched ?? trimmed;
  }
  const rec = toRecordOrNull(raw);
  if (rec) {
    if (readCaseField<boolean>(rec, 'allVersions') === true) return 'AllVersions';
    if (readCaseField<boolean>(rec, 'isDraft') === true) return 'Draft';
    if (readCaseField<boolean>(rec, 'isLatestAndPublished') === true) return 'LatestAndPublished';
    if (readCaseField<boolean>(rec, 'isLatestOrPublished') === true) return 'LatestOrPublished';
    if (readCaseField<boolean>(rec, 'isLatest') === true) return 'Latest';
    if (readCaseField<boolean>(rec, 'isPublished') === true) return 'Published';
    const ver = Number(readCaseField<unknown>(rec, 'version'));
    if (Number.isInteger(ver) && ver > 0) return String(ver);
  }
  return fallback;
}

/* ------------------------------------------------------------------ *
 * Raw Elsa JSON Envelope Unwrapper
 * ------------------------------------------------------------------ */

export type ElsaWorkflowJsonSourceFormat =
  | 'save-request'
  | 'wrapped-definition'
  | 'definition-model'
  | 'raw-root';

export interface UnwrappedElsaWorkflowJson {
  sourceFormat: ElsaWorkflowJsonSourceFormat;
  publish?: boolean | null;
  model: Record<string, unknown>;
}

/**
 * Unwraps any valid Elsa 3.9 workflow JSON payload (`SaveWorkflowDefinitionRequest`,
 * `{ workflowDefinition }`, `WorkflowDefinitionModel`, or a bare `Elsa.Flowchart` / `Elsa.Sequence` /
 * `Elsa.StateMachine` root activity) into a normalized model object shape.
 */
export function unwrapElsaWorkflowJson(raw: unknown): UnwrappedElsaWorkflowJson {
  const input = typeof raw === 'string' ? (JSON.parse(raw) as unknown) : raw;
  const rec = toRecordOrNull(input);
  if (!rec) {
    throw new Error('Elsa workflow JSON must be an object or JSON string.');
  }

  const nestedModel = toRecordOrNull(readCaseField<unknown>(rec, 'model'));
  if (nestedModel) {
    const publishRaw = readCaseField<unknown>(rec, 'publish');
    return {
      sourceFormat: 'save-request',
      publish: typeof publishRaw === 'boolean' ? publishRaw : null,
      model: nestedModel,
    };
  }

  const wrappedDef = toRecordOrNull(readCaseField<unknown>(rec, 'workflowDefinition'));
  if (wrappedDef) {
    return {
      sourceFormat: 'wrapped-definition',
      model: wrappedDef,
    };
  }

  const hasRoot = Boolean(toRecordOrNull(readCaseField<unknown>(rec, 'root')));
  const rootTypeCandidate = readCaseField<unknown>(rec, 'type');
  const looksLikeBareRoot =
    !hasRoot &&
    typeof rootTypeCandidate === 'string' &&
    (rootTypeCandidate.startsWith('Elsa.') ||
      Array.isArray(readCaseField<unknown>(rec, 'activities')) ||
      Array.isArray(readCaseField<unknown>(rec, 'states')));

  if (looksLikeBareRoot) {
    const inferredName = readCaseField<string>(rec, 'name') ?? 'Imported Workflow';
    return {
      sourceFormat: 'raw-root',
      model: {
        id: createClientId('ver'),
        definitionId: createClientId('wf'),
        name: inferredName,
        version: 1,
        toolVersion: '3.0.0',
        variables: [],
        inputs: [],
        outputs: [],
        outcomes: [],
        root: rec,
      },
    };
  }

  return {
    sourceFormat: 'definition-model',
    model: rec,
  };
}

export function detectWorkflowKindFromRoot(root: unknown): ElsaWorkflowKind {
  const rec = toRecordOrNull(root);
  if (!rec) return 'flowchart';
  const rawType = String(readCaseField<unknown>(rec, 'type') ?? '').trim().toLowerCase();
  if (rawType === 'elsa.sequence' || rawType === 'sequence') return 'sequence';
  if (rawType === 'elsa.statemachine' || rawType === 'statemachine') return 'statemachine';
  if (Array.isArray(readCaseField<unknown>(rec, 'states'))) return 'statemachine';
  return 'flowchart';
}

/* ------------------------------------------------------------------ *
 * Zod v4 Schemas for Elsa 3.9 Objects & Core REST Contracts
 * ------------------------------------------------------------------ */

export const elsaTypeRefSchema = z.union([
  z.string().min(1),
  z
    .object({
      typeName: z.string().optional(),
      name: z.string().optional(),
    })
    .passthrough(),
]);

export const elsaVersionOptionsSchema = z.union([
  z.enum(ELSA_VERSION_OPTION_KEYWORDS),
  z.number().int().positive(),
  z.string().regex(/^\d+$/, 'Version string must be a keyword or positive integer'),
]);

export const elsaExpressionSchema = z
  .object({
    type: z.string().min(1),
    value: z.unknown().optional(),
  })
  .passthrough();

export const elsaMemoryReferenceSchema = z
  .object({
    id: z.string().min(1),
  })
  .passthrough();

export const elsaWrappedInputSchema = z
  .object({
    typeName: z.string().min(1),
    expression: elsaExpressionSchema,
    memoryReference: elsaMemoryReferenceSchema.nullable().optional(),
  })
  .passthrough();

export const elsaBoundOutputSchema = z
  .object({
    typeName: z.string().min(1),
    memoryReference: elsaMemoryReferenceSchema,
  })
  .passthrough();

export const elsaInputDefinitionSchema = z
  .object({
    name: z.string().optional(),
    Name: z.string().optional(),
    displayName: z.string().optional(),
    DisplayName: z.string().optional(),
    description: z.string().optional(),
    Description: z.string().optional(),
    category: z.string().optional(),
    Category: z.string().optional(),
    type: elsaTypeRefSchema.optional(),
    Type: elsaTypeRefSchema.optional(),
    uiHint: z.string().nullable().optional(),
    UIHint: z.string().nullable().optional(),
    storageDriverType: elsaTypeRefSchema.nullable().optional(),
    StorageDriverType: elsaTypeRefSchema.nullable().optional(),
  })
  .passthrough();

export const elsaOutputDefinitionSchema = z
  .object({
    name: z.string().optional(),
    Name: z.string().optional(),
    displayName: z.string().optional(),
    DisplayName: z.string().optional(),
    description: z.string().optional(),
    Description: z.string().optional(),
    category: z.string().optional(),
    Category: z.string().optional(),
    type: elsaTypeRefSchema.optional(),
    Type: elsaTypeRefSchema.optional(),
  })
  .passthrough();

export const elsaVariableDefinitionSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    typeName: z.string().min(1),
    isArray: z.boolean().optional(),
    value: z.unknown().nullable().optional(),
    storageDriverTypeName: z.string().nullable().optional(),
  })
  .passthrough();

export const elsaConnectionEndpointSchema = z
  .object({
    activity: z.string().min(1).optional(),
    Activity: z.string().min(1).optional(),
    port: z.string().optional(),
    Port: z.string().optional(),
  })
  .passthrough();

export const elsaConnectionSchema = z
  .object({
    source: elsaConnectionEndpointSchema.optional(),
    Source: elsaConnectionEndpointSchema.optional(),
    target: elsaConnectionEndpointSchema.optional(),
    Target: elsaConnectionEndpointSchema.optional(),
    vertices: z.array(z.object({ x: z.number(), y: z.number() }).passthrough()).optional(),
  })
  .passthrough();

export const elsaDesignerMetadataSchema = z
  .object({
    position: z.object({ x: z.number(), y: z.number() }).optional(),
    size: z.object({ width: z.number(), height: z.number() }).optional(),
  })
  .passthrough();

export const elsaActivitySchema = z
  .object({
    id: z.string().optional(),
    Id: z.string().optional(),
    nodeId: z.string().optional(),
    NodeId: z.string().optional(),
    name: z.string().nullable().optional(),
    Name: z.string().nullable().optional(),
    type: z.string().optional(),
    Type: z.string().optional(),
    version: z.number().optional(),
    customProperties: z.record(z.string(), z.unknown()).optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const elsaStateMachineStateSchema = elsaActivitySchema
  .extend({
    isInitial: z.boolean().optional(),
    isFinal: z.boolean().optional(),
    entry: elsaActivitySchema.nullable().optional(),
    exit: elsaActivitySchema.nullable().optional(),
  })
  .passthrough();

export const elsaStateMachineTransitionSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().nullable().optional(),
    displayName: z.string().nullable().optional(),
    from: z.string().optional(),
    to: z.string().optional(),
    sourceState: z.string().optional(),
    targetState: z.string().optional(),
    order: z.number().optional(),
    trigger: elsaActivitySchema.nullable().optional(),
    condition: elsaExpressionSchema.nullable().optional(),
    action: elsaActivitySchema.nullable().optional(),
    metadata: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const elsaFlowchartRootSchema = elsaActivitySchema
  .extend({
    activities: z.array(elsaActivitySchema).optional(),
    Activities: z.array(elsaActivitySchema).optional(),
    connections: z.array(elsaConnectionSchema).optional(),
    Connections: z.array(elsaConnectionSchema).optional(),
  })
  .passthrough();

export const elsaSequenceRootSchema = elsaActivitySchema
  .extend({
    activities: z.array(elsaActivitySchema).optional(),
    Activities: z.array(elsaActivitySchema).optional(),
  })
  .passthrough();

export const elsaStateMachineRootSchema = elsaActivitySchema
  .extend({
    initialState: z.string().nullable().optional(),
    InitialState: z.string().nullable().optional(),
    states: z.array(elsaStateMachineStateSchema).optional(),
    States: z.array(elsaStateMachineStateSchema).optional(),
    transitions: z.array(elsaStateMachineTransitionSchema).optional(),
    Transitions: z.array(elsaStateMachineTransitionSchema).optional(),
  })
  .passthrough();

export const elsaWorkflowOptionsSchema = z
  .object({
    activationStrategyType: z.string().nullable().optional(),
    incidentStrategyType: z.string().nullable().optional(),
    commitStrategyName: z.string().nullable().optional(),
    usableAsActivity: z.boolean().nullable().optional(),
    autoUpdateConsumingWorkflows: z.boolean().optional(),
    activityCategory: z.string().nullable().optional(),
  })
  .passthrough();

export const elsaWorkflowDefinitionModelSchema = z
  .object({
    id: z.string().optional(),
    Id: z.string().optional(),
    definitionId: z.string().optional(),
    DefinitionId: z.string().optional(),
    tenantId: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    Name: z.string().nullable().optional(),
    description: z.string().nullable().optional(),
    version: z.union([z.number(), z.string()]).optional(),
    toolVersion: z.string().nullable().optional(),
    variables: z.array(elsaVariableDefinitionSchema).nullable().optional(),
    inputs: z.array(elsaInputDefinitionSchema).nullable().optional(),
    outputs: z.array(elsaOutputDefinitionSchema).nullable().optional(),
    outcomes: z.array(z.string()).nullable().optional(),
    customProperties: z.record(z.string(), z.unknown()).nullable().optional(),
    isPublished: z.boolean().optional(),
    isLatest: z.boolean().optional(),
    isReadonly: z.boolean().optional(),
    isSystem: z.boolean().optional(),
    usableAsActivity: z.boolean().nullable().optional(),
    options: elsaWorkflowOptionsSchema.nullable().optional(),
    root: elsaActivitySchema.nullable().optional(),
    Root: elsaActivitySchema.nullable().optional(),
  })
  .passthrough();

export const elsaSaveWorkflowDefinitionRequestSchema = z
  .object({
    model: elsaWorkflowDefinitionModelSchema,
    publish: z.boolean().nullable().optional(),
  })
  .passthrough();

export const elsaActivityHandleSchema = z
  .object({
    activityId: z.string().nullable().optional(),
    activityNodeId: z.string().nullable().optional(),
    activityInstanceId: z.string().nullable().optional(),
    activityHash: z.string().nullable().optional(),
  })
  .passthrough();

export const elsaExecuteWorkflowPostRequestSchema = z
  .object({
    correlationId: z.string().optional(),
    name: z.string().optional(),
    triggerActivityId: z.string().optional(),
    activityHandle: elsaActivityHandleSchema.optional(),
    versionOptions: elsaVersionOptionsSchema.optional(),
    input: z.record(z.string(), z.unknown()).optional(),
    variables: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const elsaExecuteWorkflowGetRequestSchema = z
  .object({
    correlationId: z.string().optional(),
    name: z.string().optional(),
    triggerActivityId: z.string().optional(),
    activityHandle: elsaActivityHandleSchema.optional(),
    versionOptions: elsaVersionOptionsSchema.optional(),
    input: z.string().optional(),
    variables: z.string().optional(),
  })
  .passthrough();

export const elsaWorkflowStateSchema = z
  .object({
    id: z.string().optional(),
    Id: z.string().optional(),
    definitionId: z.string().optional(),
    definitionVersionId: z.string().optional(),
    definitionVersion: z.union([z.number(), z.string()]).optional(),
    correlationId: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    status: z.string().optional(),
    Status: z.string().optional(),
    subStatus: z.string().optional(),
    SubStatus: z.string().optional(),
    isExecuting: z.boolean().optional(),
    bookmarks: z.array(z.record(z.string(), z.unknown())).optional(),
    incidents: z.array(z.record(z.string(), z.unknown())).optional(),
    input: z.record(z.string(), z.unknown()).optional(),
    Input: z.record(z.string(), z.unknown()).optional(),
    output: z.record(z.string(), z.unknown()).optional(),
    Output: z.record(z.string(), z.unknown()).optional(),
    properties: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const elsaExecuteWorkflowResponseSchema = z
  .object({
    workflowState: elsaWorkflowStateSchema.optional(),
    WorkflowState: elsaWorkflowStateSchema.optional(),
  })
  .passthrough();

export const elsaDispatchWorkflowRequestSchema = z
  .object({
    instanceId: z.string().optional(),
    correlationId: z.string().optional(),
    triggerActivityId: z.string().optional(),
    versionOptions: elsaVersionOptionsSchema.optional(),
    input: z.record(z.string(), z.unknown()).optional(),
    channel: z.string().optional(),
  })
  .passthrough();

export const elsaDispatchWorkflowResponseSchema = z
  .object({
    workflowInstanceId: z.string().optional(),
    WorkflowInstanceId: z.string().optional(),
  })
  .passthrough();

export const elsaBookmarkResumeRequestSchema = z
  .object({
    bookmarkId: z.string().optional(),
    activityTypeName: z.string().optional(),
    workflowInstanceId: z.string().optional(),
    correlationId: z.string().optional(),
    input: z.record(z.string(), z.unknown()).optional(),
  })
  .passthrough();

export const elsaUpdateInstanceVariablesRequestSchema = z
  .object({
    variables: z.array(
      z.object({
        id: z.string().min(1),
        value: z.unknown(),
      }),
    ),
  })
  .passthrough();

export const elsaWorkflowInstanceModelSchema = z
  .object({
    id: z.string().optional(),
    Id: z.string().optional(),
    definitionId: z.string().optional(),
    definitionVersionId: z.string().optional(),
    version: z.union([z.number(), z.string()]).optional(),
    status: z.string().optional(),
    subStatus: z.string().optional(),
    correlationId: z.string().nullable().optional(),
    name: z.string().nullable().optional(),
    workflowState: elsaWorkflowStateSchema.optional(),
    WorkflowState: elsaWorkflowStateSchema.optional(),
  })
  .passthrough();

export const elsaLabelModelSchema = z
  .object({
    id: z.string().optional(),
    name: z.string().min(1),
    normalizedName: z.string().optional(),
    description: z.string().nullable().optional(),
    color: z.string().nullable().optional(),
  })
  .passthrough();

export const elsaSchemas = {
  typeRef: elsaTypeRefSchema,
  versionOptions: elsaVersionOptionsSchema,
  expression: elsaExpressionSchema,
  memoryReference: elsaMemoryReferenceSchema,
  wrappedInput: elsaWrappedInputSchema,
  boundOutput: elsaBoundOutputSchema,
  inputDefinition: elsaInputDefinitionSchema,
  outputDefinition: elsaOutputDefinitionSchema,
  variableDefinition: elsaVariableDefinitionSchema,
  connectionEndpoint: elsaConnectionEndpointSchema,
  connection: elsaConnectionSchema,
  designerMetadata: elsaDesignerMetadataSchema,
  activity: elsaActivitySchema,
  stateMachineState: elsaStateMachineStateSchema,
  stateMachineTransition: elsaStateMachineTransitionSchema,
  flowchartRoot: elsaFlowchartRootSchema,
  sequenceRoot: elsaSequenceRootSchema,
  stateMachineRoot: elsaStateMachineRootSchema,
  workflowOptions: elsaWorkflowOptionsSchema,
  workflowDefinitionModel: elsaWorkflowDefinitionModelSchema,
  saveWorkflowDefinitionRequest: elsaSaveWorkflowDefinitionRequestSchema,
  activityHandle: elsaActivityHandleSchema,
  executeWorkflowPostRequest: elsaExecuteWorkflowPostRequestSchema,
  executeWorkflowGetRequest: elsaExecuteWorkflowGetRequestSchema,
  executeWorkflowResponse: elsaExecuteWorkflowResponseSchema,
  dispatchWorkflowRequest: elsaDispatchWorkflowRequestSchema,
  dispatchWorkflowResponse: elsaDispatchWorkflowResponseSchema,
  bookmarkResumeRequest: elsaBookmarkResumeRequestSchema,
  updateInstanceVariablesRequest: elsaUpdateInstanceVariablesRequestSchema,
  workflowState: elsaWorkflowStateSchema,
  workflowInstanceModel: elsaWorkflowInstanceModelSchema,
  labelModel: elsaLabelModelSchema,
} as const;

export function validateElsaSchema<TSchema extends z.ZodType>(
  schema: TSchema,
  data: unknown,
): { ok: true; data: z.infer<TSchema> } | { ok: false; errors: string[] } {
  const result = schema.safeParse(data);
  if (result.success) {
    return { ok: true, data: result.data };
  }
  const errors = result.error.issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join('.') : 'root';
    return `${path}: ${issue.message}`;
  });
  return { ok: false, errors };
}
