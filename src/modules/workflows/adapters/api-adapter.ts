import type {
  WorkflowExecuteResult,
  WorkflowInstanceModel,
} from '@/modules/workflows/types/elsa.types';
import {
  extractWorkflowOutputs,
} from './io-adapter';
import {
  normalizeElsaVersionOptions,
  readEnvelopeField,
  toRecordOrNull,
} from './elsa-schema';

export interface ElsaExecutionPayload {
  correlationId?: string;
  name?: string;
  triggerActivityId?: string;
  input?: Record<string, unknown>;
  variables?: Record<string, unknown>;
  versionOptions?: string;
}

/**
 * Builds the JSON body for `POST /workflow-definitions/{id}/execute`
 * (`PostRequest`: correlationId, name, triggerActivityId, versionOptions, input, variables).
 */
export function buildExecuteRequestBody(payload: ElsaExecutionPayload): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (payload.correlationId?.trim()) body.correlationId = payload.correlationId.trim();
  if (payload.name?.trim()) body.name = payload.name.trim();
  if (payload.triggerActivityId?.trim()) body.triggerActivityId = payload.triggerActivityId.trim();
  if (payload.versionOptions?.trim()) body.versionOptions = normalizeElsaVersionOptions(payload.versionOptions);
  if (payload.input && Object.keys(payload.input).length > 0) body.input = payload.input;
  if (payload.variables && Object.keys(payload.variables).length > 0) body.variables = payload.variables;
  return body;
}

/** Dispatch `Request` has NO `variables` property, so it is dropped. */
export function buildDispatchRequestBody(payload: ElsaExecutionPayload): Record<string, unknown> {
  const { variables: _variables, ...rest } = payload;
  const body = buildExecuteRequestBody(rest);
  delete body.name;
  return body;
}

export function buildResumeBookmarkBody(payload: {
  bookmarkId?: string;
  activityTypeName?: string;
  workflowInstanceId?: string;
  correlationId?: string;
  input?: Record<string, unknown>;
}): Record<string, unknown> {
  const body: Record<string, unknown> = {};
  if (payload.bookmarkId) body.bookmarkId = payload.bookmarkId;
  if (payload.activityTypeName) body.activityTypeName = payload.activityTypeName;
  if (payload.workflowInstanceId) body.workflowInstanceId = payload.workflowInstanceId;
  if (payload.correlationId) body.correlationId = payload.correlationId;
  if (payload.input && Object.keys(payload.input).length > 0) body.input = payload.input;
  return body;
}

/** Normalizes `{ workflowState }` (Elsa 3.9) or legacy flat Execute responses. */
export function parseExecuteResponse(raw: unknown): WorkflowExecuteResult {
  const rec = toRecordOrNull(raw) ?? {};
  const stateRec = toRecordOrNull(readEnvelopeField<unknown>(rec, 'workflowState', 'WorkflowState'));
  const io = extractWorkflowOutputs(raw);
  const normalizedState: WorkflowExecuteResult['workflowState'] = stateRec
    ? ({
        ...stateRec,
        id: io.workflowInstanceId,
        status: io.status,
        subStatus: io.subStatus,
        incidents: io.incidents,
        bookmarks: io.bookmarks,
        input: io.input ?? undefined,
        output: io.output ?? undefined,
      } as WorkflowExecuteResult['workflowState'])
    : undefined;

  return {
    ...(normalizedState ? { workflowState: normalizedState } : {}),
    workflowInstanceId: io.workflowInstanceId,
    status: io.status,
    subStatus: io.subStatus,
    incidents: io.incidents,
    bookmarks: io.bookmarks,
    input: io.input,
    output: io.output,
  };
}

export function parseDispatchResponse(raw: unknown): { workflowInstanceId?: string } {
  const rec = toRecordOrNull(raw);
  return {
    workflowInstanceId: readEnvelopeField<string>(rec ?? undefined, 'workflowInstanceId', 'WorkflowInstanceId'),
  };
}

export type { WorkflowInstanceModel };

export const elsaApiAdapter = {
  buildExecuteBody: buildExecuteRequestBody,
  buildDispatchBody: buildDispatchRequestBody,
  buildResumeBookmarkBody,
  parseExecute: parseExecuteResponse,
  parseDispatch: parseDispatchResponse,
  normalizeVersionOptions: normalizeElsaVersionOptions,
} as const;
