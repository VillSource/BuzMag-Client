import type {
  ActivityDescriptor,
  ElsaConnection,
  ElsaFlowchartActivity,
  ElsaFlowchartRoot,
  ElsaRootTypeName,
  ElsaSequenceRoot,
  ElsaStateMachineRoot,
  ElsaStateMachineState,
  ElsaStateMachineTransition,
  ElsaWorkflowKind,
  InputDefinition,
  LinkedWorkflowDefinitionModel,
  SaveWorkflowDefinitionRequest,
  VariableDefinition,
  WorkflowDefinitionModel,
  WorkflowStudioDraftState,
} from '@/modules/workflows/types/elsa.types';
import {
  buildSaveWorkflowRequest,
  collectAllWorkflowActivities,
  createEmptyDraftState,
  detectWorkflowKindFromModel,
  ensureDraftState,
  extractFlowchartRoot,
  getWorkflowKindMeta,
  modelToDraftState,
  normalizeWorkflowDefinitionModel,
  rootTypeToWorkflowKind,
  syncDraftInputRefs,
  syncDraftVariableRefs,
  workflowKindToRootType,
  type ElsaStudioEdge,
  type ElsaStudioNode,
} from '@/modules/workflows/utils/flowchart-mapper';
import {
  detectWorkflowKindFromRoot,
  elsaWorkflowDefinitionModelSchema,
  type ElsaWorkflowJsonSourceFormat,
  stripCaseKeys,
  unwrapElsaWorkflowJson,
  validateElsaSchema,
} from './elsa-schema';
import {
  normalizeInputDefinitions,
  normalizeOutputDefinitions,
  serializeInputDefinition,
  serializeOutputDefinition,
} from './io-adapter';

export interface ParseElsaWorkflowOptions {
  labelIds?: string[];
  preferAliasStorageDriver?: boolean;
}

export interface ParseElsaWorkflowResult {
  sourceFormat: ElsaWorkflowJsonSourceFormat;
  publish?: boolean | null;
  model: LinkedWorkflowDefinitionModel;
  draft: WorkflowStudioDraftState;
  warnings: string[];
}

export interface ExportElsaWorkflowOptions {
  publish?: boolean;
  wrapAsSaveRequest?: boolean;
  preferAliasStorageDriver?: boolean;
  targetVersionOverride?: { id?: string; version?: number };
}

/**
 * Parses and validates any Elsa 3.9 workflow JSON input (`WorkflowDefinitionModel`,
 * `SaveWorkflowDefinitionRequest`, `{ workflowDefinition }`, or a bare `Elsa.Flowchart` /
 * `Elsa.Sequence` / `Elsa.StateMachine` root activity) in camelCase or PascalCase and
 * converts it into normalized Studio `model` + `draft` objects.
 */
export function parseElsaWorkflowJson(
  rawOrText: unknown,
  options?: ParseElsaWorkflowOptions,
): ParseElsaWorkflowResult {
  const unwrapped = unwrapElsaWorkflowJson(rawOrText);
  const validation = validateElsaSchema(elsaWorkflowDefinitionModelSchema, unwrapped.model);
  const warnings = validation.ok ? [] : validation.errors;

  const model = normalizeWorkflowDefinitionModel(unwrapped.model);
  const draft = modelToDraftState(model, options?.labelIds ?? []);

  return {
    sourceFormat: unwrapped.sourceFormat,
    publish: unwrapped.publish,
    model,
    draft,
    warnings,
  };
}

/**
 * Serializes a `WorkflowStudioDraftState` into a clean Elsa 3.9 `WorkflowDefinitionModel`
 * (optionally providing updated React Flow `nodes` and `edges` to flush coordinates & edges first).
 */
export function draftToWorkflowModel(
  rawDraft: WorkflowStudioDraftState,
  options?: {
    nodes?: ElsaStudioNode[];
    edges?: ElsaStudioEdge[];
    publish?: boolean;
    preferAliasStorageDriver?: boolean;
    targetVersionOverride?: { id?: string; version?: number };
  },
): LinkedWorkflowDefinitionModel {
  const saveReq = buildSaveWorkflowRequest(
    rawDraft,
    options?.nodes ?? [],
    options?.edges ?? [],
    Boolean(options?.publish ?? rawDraft.isPublished),
    options?.targetVersionOverride,
  );
  const normalized = normalizeWorkflowDefinitionModel(saveReq.model);

  if (options?.preferAliasStorageDriver) {
    normalized.inputs = (normalized.inputs ?? []).map((input) =>
      serializeInputDefinition(input, { preferAliasStorageDriver: true }),
    );
    normalized.outputs = (normalized.outputs ?? []).map((output) =>
      serializeOutputDefinition(output),
    );
  }

  return normalized;
}

/**
 * Exports a draft (and optional live React Flow nodes/edges) as a formatted Elsa 3.9 JSON string
 * matching `WorkflowDefinitionModel` or `SaveWorkflowDefinitionRequest`.
 */
export function exportWorkflowToElsaJson(
  rawDraft: WorkflowStudioDraftState,
  options?: ExportElsaWorkflowOptions & { nodes?: ElsaStudioNode[]; edges?: ElsaStudioEdge[] },
): string {
  const publish = options?.publish ?? rawDraft.isPublished;
  const saveReq = buildSaveWorkflowRequest(
    rawDraft,
    options?.nodes ?? [],
    options?.edges ?? [],
    publish,
    options?.targetVersionOverride,
  );

  const model = options?.preferAliasStorageDriver && saveReq.model
    ? {
        ...saveReq.model,
        inputs: normalizeInputDefinitions(saveReq.model.inputs).map((input) =>
          serializeInputDefinition(input, { preferAliasStorageDriver: true }),
        ),
        outputs: normalizeOutputDefinitions(saveReq.model.outputs).map((output) =>
          serializeOutputDefinition(output),
        ),
      }
    : saveReq.model;

  const payload = options?.wrapAsSaveRequest ? { publish: saveReq.publish, model } : model;
  return JSON.stringify(payload, null, 2);
}

/**
 * Validates and normalizes arbitrary pasted/imported workflow JSON into a clean
 * `WorkflowDefinitionModel` ready for `PUT /api/v1/elsa/workflow-definitions/import`.
 */
export function prepareWorkflowImportPayload(rawOrText: unknown): WorkflowDefinitionModel {
  const parsed = parseElsaWorkflowJson(rawOrText, { preferAliasStorageDriver: true });
  return draftToWorkflowModel(parsed.draft, {
    publish: parsed.publish ?? parsed.draft.isPublished,
    preferAliasStorageDriver: true,
  });
}

/** Serializes canonical `SaveWorkflowDefinitionRequest` (`{ publish, model }`). */
export function draftToSaveWorkflowRequest(
  rawDraft: WorkflowStudioDraftState,
  nodes: ElsaStudioNode[],
  edges: ElsaStudioEdge[],
  publish: boolean,
  targetVersionOverride?: { id?: string; version?: number },
): SaveWorkflowDefinitionRequest {
  return buildSaveWorkflowRequest(rawDraft, nodes, edges, publish, targetVersionOverride);
}

/** Builds a bare Elsa root activity (`Elsa.Flowchart`, `Elsa.Sequence`, or `Elsa.StateMachine`) from a draft. */
export function draftToWorkflowRoot(
  rawDraft: WorkflowStudioDraftState,
  nodes: ElsaStudioNode[] = [],
  edges: ElsaStudioEdge[] = [],
): ElsaFlowchartRoot | ElsaSequenceRoot | ElsaStateMachineRoot {
  const saveReq = buildSaveWorkflowRequest(rawDraft, nodes, edges, rawDraft.isPublished);
  return saveReq.model?.root as ElsaFlowchartRoot | ElsaSequenceRoot | ElsaStateMachineRoot;
}

export const elsaWorkflowAdapter = {
  kindToRootType: workflowKindToRootType,
  rootTypeToKind: rootTypeToWorkflowKind,
  getKindMeta: getWorkflowKindMeta,
  detectKindFromModel: detectWorkflowKindFromModel,
  detectKindFromRoot: detectWorkflowKindFromRoot,
  normalizeModel: normalizeWorkflowDefinitionModel,
  extractRoot: extractFlowchartRoot,
  createEmptyDraft: createEmptyDraftState,
  ensureDraft: ensureDraftState,
  fromModel: modelToDraftState,
  parseJson: parseElsaWorkflowJson,
  toModel: draftToWorkflowModel,
  toRoot: draftToWorkflowRoot,
  toSaveRequest: draftToSaveWorkflowRequest,
  toExportJson: exportWorkflowToElsaJson,
  prepareImportPayload: prepareWorkflowImportPayload,
  collectAllActivities: collectAllWorkflowActivities,
  syncInputRefs: syncDraftInputRefs,
  syncVariableRefs: syncDraftVariableRefs,
  stripCaseKeys,
} as const;

export type {
  ActivityDescriptor,
  ElsaConnection,
  ElsaFlowchartActivity,
  ElsaFlowchartRoot,
  ElsaRootTypeName,
  ElsaSequenceRoot,
  ElsaStateMachineRoot,
  ElsaStateMachineState,
  ElsaStateMachineTransition,
  ElsaWorkflowKind,
  InputDefinition,
  LinkedWorkflowDefinitionModel,
  SaveWorkflowDefinitionRequest,
  VariableDefinition,
  WorkflowStudioDraftState,
};
