import { mutationOptions, queryOptions } from '@tanstack/react-query';
import { elsaWorkflowsApiEndpointsActivityDescriptorsListList } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsActivityDescriptorsListList';
import { elsaWorkflowsApiEndpointsCommitStrategiesActivitiesListList } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsCommitStrategiesActivitiesListList';
import { elsaWorkflowsApiEndpointsCommitStrategiesWorkflowsListList } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsCommitStrategiesWorkflowsListList';
import { elsaDashboardApiEndpointsDashboardOverviewEndpoint } from '@/core/api/generated/clients/elsa/elsaDashboardApiEndpointsDashboardOverviewEndpoint';
import { elsaWorkflowsApiEndpointsIncidentStrategiesListList } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsIncidentStrategiesListList';
import { elsaWorkflowsApiEndpointsLogPersistenceStrategiesListEndpoint } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsLogPersistenceStrategiesListEndpoint';
import { elsaWorkflowsApiEndpointsScriptingExpressionDescriptorsListList } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsScriptingExpressionDescriptorsListList';
import { elsaWorkflowsApiEndpointsStorageDriversListList } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsStorageDriversListList';
import { elsaWorkflowsApiEndpointsVariableTypesListList } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsVariableTypesListList';
import { elsaWorkflowsApiEndpointsWorkflowActivationStrategiesListList } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowActivationStrategiesListList';
import { elsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost';
import { elsaWorkflowsApiEndpointsWorkflowDefinitionsReloadReload } from '@/core/api/generated/clients/elsa/elsaWorkflowsApiEndpointsWorkflowDefinitionsReloadReload';
import { client } from '@/core/utils/kubb-client';
import {
  buildDispatchRequestBody,
  buildExecuteRequestBody,
  buildResumeBookmarkBody,
  parseDispatchResponse,
  parseExecuteResponse,
} from '@/modules/workflows/adapters/api-adapter';
import type {
  ActivityDescriptor,
  ActivityExecutionRecord,
  ActivityExecutionRecordSummary,
  ActivityOptionItem,
  CommitStrategyDescriptor,
  DashboardOverview,
  ElsaListResponse,
  ExpressionDescriptorModel,
  IncidentStrategyDescriptor,
  LinkedWorkflowDefinitionModel,
  LinkedWorkflowDefinitionSummary,
  LogPersistenceStrategyDescriptor,
  PagedListResponseOfLinkedWorkflowDefinitionSummary,
  ResolvedVariableModel,
  SaveWorkflowDefinitionRequest,
  StorageDriverDescriptor,
  VariableTypeDescriptor,
  WorkflowActivationStrategyDescriptor,
  WorkflowDefinitionModel,
  WorkflowExecuteResult,
  WorkflowExecutionLogRecord,
  WorkflowExecutionVersionOption,
  WorkflowInstanceModel,
  WorkflowInstanceSummary,
  WorkflowLabelModel,
  WorkflowStatusKey,
  WorkflowSubStatusKey,
} from '@/modules/workflows/types/elsa.types';

/* ------------------------------------------------------------------ *
 * Descriptor Catalog Queries
 * ------------------------------------------------------------------ */

export function activityDescriptorsQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/descriptors/activities' }] as const,
    queryFn: async ({ signal }) => {
      const res = await elsaWorkflowsApiEndpointsActivityDescriptorsListList({ signal });
      return res.data as unknown as ElsaListResponse<ActivityDescriptor>;
    },
    staleTime: 300_000,
  });
}

export function variableTypesQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/descriptors/variables' }] as const,
    queryFn: async ({ signal }) => {
      const res = await elsaWorkflowsApiEndpointsVariableTypesListList({ signal });
      return res.data as unknown as ElsaListResponse<VariableTypeDescriptor>;
    },
    staleTime: 300_000,
  });
}

export function storageDriversQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/descriptors/storage-drivers' }] as const,
    queryFn: async ({ signal }) => {
      const res = await elsaWorkflowsApiEndpointsStorageDriversListList({ signal });
      return res.data as unknown as ElsaListResponse<StorageDriverDescriptor>;
    },
    staleTime: 300_000,
  });
}

export function expressionDescriptorsQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/descriptors/expression-descriptors' }] as const,
    queryFn: async ({ signal }) => {
      const res = await elsaWorkflowsApiEndpointsScriptingExpressionDescriptorsListList({ signal });
      return res.data as unknown as ElsaListResponse<ExpressionDescriptorModel>;
    },
    staleTime: 300_000,
  });
}

export function activationStrategiesQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/descriptors/workflow-activation-strategies' }] as const,
    queryFn: async ({ signal }) => {
      const res = await elsaWorkflowsApiEndpointsWorkflowActivationStrategiesListList({ signal });
      return res.data as unknown as ElsaListResponse<WorkflowActivationStrategyDescriptor>;
    },
    staleTime: 300_000,
  });
}

export function incidentStrategiesQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/descriptors/incident-strategies' }] as const,
    queryFn: async ({ signal }) => {
      const res = await elsaWorkflowsApiEndpointsIncidentStrategiesListList({ signal });
      return res.data as unknown as ElsaListResponse<IncidentStrategyDescriptor>;
    },
    staleTime: 300_000,
  });
}

export function workflowCommitStrategiesQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/descriptors/commit-strategies/workflows' }] as const,
    queryFn: async ({ signal }) => {
      const res = await elsaWorkflowsApiEndpointsCommitStrategiesWorkflowsListList({ signal });
      return res.data as unknown as ElsaListResponse<CommitStrategyDescriptor>;
    },
    staleTime: 300_000,
  });
}

export function activityCommitStrategiesQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/descriptors/commit-strategies/activities' }] as const,
    queryFn: async ({ signal }) => {
      const res = await elsaWorkflowsApiEndpointsCommitStrategiesActivitiesListList({ signal });
      return res.data as unknown as ElsaListResponse<CommitStrategyDescriptor>;
    },
    staleTime: 300_000,
  });
}

export function logPersistenceStrategiesQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/descriptors/log-persistence-strategies' }] as const,
    queryFn: async ({ signal }) => {
      const res = await elsaWorkflowsApiEndpointsLogPersistenceStrategiesListEndpoint({ signal });
      return res.data as unknown as ElsaListResponse<LogPersistenceStrategyDescriptor>;
    },
    staleTime: 300_000,
  });
}

export function activityPropertyOptionsQueryOptions(
  activityTypeName: string,
  propertyName: string,
  context?: Record<string, unknown>,
) {
  return queryOptions({
    queryKey: [
      { url: '/api/v1/elsa/descriptors/activities/options' },
      activityTypeName,
      propertyName,
      context ?? {},
    ] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{ 200: { items?: ActivityOptionItem[] } | ActivityOptionItem[] }>({
        method: 'POST',
        url: '/api/v1/elsa/descriptors/activities/{activityTypeName}/options/{propertyName}',
        path: { activityTypeName, propertyName },
        body: { context: context ?? {} },
        contentType: 'application/json',
        signal,
      });
      const payload = res.data;
      if (Array.isArray(payload)) return payload;
      return payload?.items ?? [];
    },
    staleTime: 60_000,
  });
}

/* ------------------------------------------------------------------ *
 * Workflow Definitions Queries & Mutations
 * ------------------------------------------------------------------ */

export interface WorkflowDefinitionsListParams {
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  isPublished?: boolean;
  versionOptions?: 'Latest' | 'Published' | 'Draft' | 'AllVersions';
  labelIds?: string[];
}

export function workflowDefinitionsListQueryOptions(params: WorkflowDefinitionsListParams = {}) {
  const query: Record<string, unknown> = {
    Page: Math.max(0, (params.pageNumber ?? 1) - 1),
    PageSize: params.pageSize ?? 15,
    VersionOptions: params.versionOptions ?? 'Latest',
  };
  if (params.searchTerm?.trim()) {
    query.SearchTerm = params.searchTerm.trim();
  }
  if (typeof params.isPublished === 'boolean') {
    query.IsPublished = params.isPublished;
  }

  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/workflow-definitions' }, query] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{ 200: PagedListResponseOfLinkedWorkflowDefinitionSummary }>({
        method: 'GET',
        url: '/api/v1/elsa/workflow-definitions',
        query,
        signal,
      });
      return res.data;
    },
  });
}

export function workflowDefinitionByDefinitionIdQueryOptions(
  definitionId: string,
  versionOptions: string = 'Latest',
) {
  return queryOptions({
    queryKey: [
      { url: '/api/v1/elsa/workflow-definitions/by-definition-id' },
      definitionId,
      versionOptions,
    ] as const,
    queryFn: async ({ signal }) => {
      try {
        const res = await client<{ 200: LinkedWorkflowDefinitionModel }>({
          method: 'GET',
          url: '/api/v1/elsa/workflow-definitions/by-definition-id/{definitionId}',
          path: { definitionId },
          query: { VersionOptions: versionOptions },
          signal,
        });
        if (res.data) return res.data;
      } catch (err) {
        if (signal?.aborted) throw err;
      }

      const fallbackRes = await client<{ 200: LinkedWorkflowDefinitionModel }>({
        method: 'GET',
        url: '/api/v1/elsa/workflow-definitions/{definitionId}',
        path: { definitionId },
        query: { VersionOptions: versionOptions },
        signal,
      });
      return fallbackRes.data;
    },
  });
}

export function workflowDefinitionByIdQueryOptions(id: string) {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/workflow-definitions/by-id' }, id] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{ 200: LinkedWorkflowDefinitionModel }>({
        method: 'GET',
        url: '/api/v1/elsa/workflow-definitions/by-id/{id}',
        path: { id },
        signal,
      });
      return res.data;
    },
  });
}

export function workflowDefinitionVersionsQueryOptions(definitionId: string) {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/workflow-definitions/versions' }, definitionId] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{
        200:
          | ElsaListResponse<LinkedWorkflowDefinitionSummary>
          | LinkedWorkflowDefinitionSummary[]
          | { Items?: LinkedWorkflowDefinitionSummary[] };
      }>({
        method: 'GET',
        url: '/api/v1/elsa/workflow-definitions/{definitionId}/versions',
        path: { definitionId },
        signal,
      });
      const payload = res.data;
      if (Array.isArray(payload)) {
        return { items: payload, count: payload.length, totalCount: payload.length };
      }
      const items =
        (payload as ElsaListResponse<LinkedWorkflowDefinitionSummary>)?.items ??
        (payload as { Items?: LinkedWorkflowDefinitionSummary[] })?.Items ??
        [];
      return {
        items,
        count: items.length,
        totalCount: items.length,
      };
    },
  });
}

export function workflowDefinitionConsumersQueryOptions(definitionId: string) {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/workflow-definitions/consumers' }, definitionId] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{ 200: ElsaListResponse<LinkedWorkflowDefinitionSummary> }>({
        method: 'GET',
        url: '/api/v1/elsa/workflow-definitions/{definitionId}/consumers',
        path: { definitionId },
        signal,
      });
      return res.data;
    },
  });
}

export async function checkWorkflowNameUnique(name: string, definitionId?: string): Promise<boolean> {
  const res = await client<{ 200: { isUnique?: boolean } }>({
    method: 'GET',
    url: '/api/v1/elsa/workflow-definitions/validation/is-name-unique',
    query: { Name: name, ...(definitionId ? { DefinitionId: definitionId } : {}) },
  });
  return res.data?.isUnique ?? true;
}

export function saveWorkflowDefinitionMutationOptions() {
  return mutationOptions({
    mutationFn: async (request: SaveWorkflowDefinitionRequest) => {
      const res = await elsaWorkflowsApiEndpointsWorkflowDefinitionsPostPost({ body: request });
      return res.data as LinkedWorkflowDefinitionModel;
    },
  });
}

export function publishWorkflowDefinitionMutationOptions() {
  return mutationOptions({
    mutationFn: async (definitionId: string) => {
      const res = await client<{ 200: LinkedWorkflowDefinitionModel }>({
        method: 'POST',
        url: '/api/v1/elsa/workflow-definitions/{definitionId}/publish',
        path: { definitionId },
        body: {},
        contentType: 'application/json',
      });
      return res.data;
    },
  });
}

export function retractWorkflowDefinitionMutationOptions() {
  return mutationOptions({
    mutationFn: async (definitionId: string) => {
      const res = await client<{ 200: LinkedWorkflowDefinitionModel }>({
        method: 'POST',
        url: '/api/v1/elsa/workflow-definitions/{definitionId}/retract',
        path: { definitionId },
        body: {},
        contentType: 'application/json',
      });
      return res.data;
    },
  });
}

export function revertWorkflowVersionMutationOptions() {
  return mutationOptions({
    mutationFn: async ({ definitionId, version }: { definitionId: string; version: number }) => {
      const res = await client<{ 200: LinkedWorkflowDefinitionModel }>({
        method: 'POST',
        url: '/api/v1/elsa/workflow-definitions/{definitionId}/revert/{version}',
        path: { definitionId, version },
      });
      return res.data;
    },
  });
}

export function deleteWorkflowDefinitionMutationOptions() {
  return mutationOptions({
    mutationFn: async (definitionId: string) => {
      await client({
        method: 'DELETE',
        url: '/api/v1/elsa/workflow-definitions/{definitionId}',
        path: { definitionId },
      });
    },
  });
}

export function deleteWorkflowVersionMutationOptions() {
  return mutationOptions({
    mutationFn: async ({ definitionId, version }: { definitionId: string; version: number }) => {
      await client({
        method: 'DELETE',
        url: '/api/v1/elsa/workflow-definitions/{definitionId}/version/{version}',
        path: { definitionId, version },
      });
    },
  });
}

export function reloadWorkflowDefinitionsMutationOptions() {
  return mutationOptions({
    mutationFn: async () => {
      await elsaWorkflowsApiEndpointsWorkflowDefinitionsReloadReload();
    },
  });
}

export function importWorkflowDefinitionMutationOptions() {
  return mutationOptions({
    mutationFn: async (model: WorkflowDefinitionModel) => {
      const res = await client<{ 200: LinkedWorkflowDefinitionModel }>({
        method: 'PUT',
        url: '/api/v1/elsa/workflow-definitions/import',
        body: model,
        contentType: 'application/json',
      });
      return res.data;
    },
  });
}

export async function exportWorkflowDefinitionJson(definitionId: string, versionOptions = 'Latest'): Promise<unknown> {
  const res = await client<{ 200: unknown }>({
    method: 'GET',
    url: '/api/v1/elsa/workflow-definitions/{definitionId}/export',
    path: { definitionId },
    query: { VersionOptions: versionOptions },
  });
  return res.data;
}

export function bulkPublishDefinitionsMutationOptions() {
  return mutationOptions({
    mutationFn: async (definitionIds: string[]) => {
      await client({
        method: 'POST',
        url: '/api/v1/elsa/bulk-actions/publish/workflow-definitions/by-definition-ids',
        body: { definitionIds },
        contentType: 'application/json',
      });
    },
  });
}

export function bulkRetractDefinitionsMutationOptions() {
  return mutationOptions({
    mutationFn: async (definitionIds: string[]) => {
      await client({
        method: 'POST',
        url: '/api/v1/elsa/bulk-actions/retract/workflow-definitions/by-definition-ids',
        body: { definitionIds },
        contentType: 'application/json',
      });
    },
  });
}

export function bulkDeleteDefinitionsMutationOptions() {
  return mutationOptions({
    mutationFn: async (ids: string[]) => {
      await client({
        method: 'POST',
        url: '/api/v1/elsa/bulk-actions/delete/workflow-definitions/by-definition-id',
        body: { ids },
        contentType: 'application/json',
      });
    },
  });
}

export interface ExecuteWorkflowPayload {
  definitionId: string;
  correlationId?: string;
  name?: string;
  triggerActivityId?: string;
  input?: Record<string, unknown>;
  variables?: Record<string, unknown>;
  versionOptions?: WorkflowExecutionVersionOption | string;
}

function readEnvelopeField<T>(rec: Record<string, unknown> | undefined, camel: string, pascal: string): T | undefined {
  if (!rec) return undefined;
  return (rec[camel] !== undefined ? rec[camel] : rec[pascal]) as T | undefined;
}

function toRecordOrNull(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/**
 * Normalizes Elsa 3 `/workflow-definitions/{definitionId}/execute` responses (`{ workflowState }`)
 * as well as legacy/flat `{ workflowInstanceId, status, subStatus, input, output }` payloads.
 */
export function normalizeWorkflowExecuteResult(raw: unknown): WorkflowExecuteResult {
  return parseExecuteResponse(raw);
}

/** Normalizes camelCase or PascalCase WorkflowInstance payloads returned by `/workflow-instances/{id}`. */
export function normalizeWorkflowInstanceModel(raw: unknown): WorkflowInstanceModel {
  const rec = toRecordOrNull(raw) ?? {};
  const rawState = readEnvelopeField<unknown>(rec, 'workflowState', 'WorkflowState');
  const stateRec = toRecordOrNull(rawState);

  const normalizedState = stateRec
    ? {
        ...stateRec,
        id: readEnvelopeField<string>(stateRec, 'id', 'Id'),
        definitionId: readEnvelopeField<string>(stateRec, 'definitionId', 'DefinitionId'),
        definitionVersionId: readEnvelopeField<string>(stateRec, 'definitionVersionId', 'DefinitionVersionId'),
        definitionVersion: readEnvelopeField<number | string>(stateRec, 'definitionVersion', 'DefinitionVersion'),
        correlationId: readEnvelopeField<string | null>(stateRec, 'correlationId', 'CorrelationId'),
        name: readEnvelopeField<string | null>(stateRec, 'name', 'Name'),
        status: readEnvelopeField<WorkflowInstanceModel['status']>(stateRec, 'status', 'Status'),
        subStatus: readEnvelopeField<WorkflowInstanceModel['subStatus']>(stateRec, 'subStatus', 'SubStatus'),
        incidents: readEnvelopeField<NonNullable<WorkflowInstanceModel['workflowState']>['incidents']>(
          stateRec,
          'incidents',
          'Incidents',
        ),
        bookmarks: readEnvelopeField<NonNullable<WorkflowInstanceModel['workflowState']>['bookmarks']>(
          stateRec,
          'bookmarks',
          'Bookmarks',
        ),
        input: toRecordOrNull(readEnvelopeField<unknown>(stateRec, 'input', 'Input')) ?? undefined,
        output: toRecordOrNull(readEnvelopeField<unknown>(stateRec, 'output', 'Output')) ?? undefined,
      }
    : undefined;

  return {
    ...(rec as WorkflowInstanceModel),
    id: readEnvelopeField<string>(rec, 'id', 'Id'),
    definitionId: readEnvelopeField<string>(rec, 'definitionId', 'DefinitionId'),
    definitionVersionId: readEnvelopeField<string>(rec, 'definitionVersionId', 'DefinitionVersionId'),
    version: readEnvelopeField<number | string>(rec, 'version', 'Version'),
    correlationId: readEnvelopeField<string | null>(rec, 'correlationId', 'CorrelationId'),
    name: readEnvelopeField<string | null>(rec, 'name', 'Name'),
    status: readEnvelopeField<WorkflowInstanceModel['status']>(rec, 'status', 'Status'),
    subStatus: readEnvelopeField<WorkflowInstanceModel['subStatus']>(rec, 'subStatus', 'SubStatus'),
    ...(normalizedState ? { workflowState: normalizedState } : {}),
  };
}

function buildExecutionRequestBody(payload: Omit<ExecuteWorkflowPayload, 'definitionId'>): Record<string, unknown> {
  return buildExecuteRequestBody(payload);
}

export function executeWorkflowDefinitionMutationOptions() {
  return mutationOptions({
    mutationFn: async ({ definitionId, ...rest }: ExecuteWorkflowPayload) => {
      const body = buildExecutionRequestBody(rest);
      const res = await client<{ 200: unknown }>({
        method: 'POST',
        url: '/api/v1/elsa/workflow-definitions/{definitionId}/execute',
        path: { definitionId },
        body,
        contentType: 'application/json',
      });
      return normalizeWorkflowExecuteResult(res.data);
    },
  });
}

export function dispatchWorkflowDefinitionMutationOptions() {
  return mutationOptions({
    mutationFn: async ({ definitionId, ...rest }: ExecuteWorkflowPayload) => {
      const body = buildDispatchRequestBody(rest);
      const res = await client<{ 200: { workflowInstanceId?: string; WorkflowInstanceId?: string } }>({
        method: 'POST',
        url: '/api/v1/elsa/workflow-definitions/{definitionId}/dispatch',
        path: { definitionId },
        body,
        contentType: 'application/json',
      });
      return parseDispatchResponse(res.data);
    },
  });
}

/* ------------------------------------------------------------------ *
 * Labels Taxonomy Queries & Mutations
 * ------------------------------------------------------------------ */

export function workflowLabelsListQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/labels' }] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{ 200: ElsaListResponse<WorkflowLabelModel> }>({
        method: 'GET',
        url: '/api/v1/elsa/labels',
        query: { Page: 0, PageSize: 100 },
        signal,
      });
      return res.data;
    },
    staleTime: 60_000,
  });
}

export function createWorkflowLabelMutationOptions() {
  return mutationOptions({
    mutationFn: async (body: { name: string; description?: string | null; color?: string | null }) => {
      const res = await client<{ 200: WorkflowLabelModel }>({
        method: 'POST',
        url: '/api/v1/elsa/labels',
        body,
        contentType: 'application/json',
      });
      return res.data;
    },
  });
}

export function updateWorkflowLabelMutationOptions() {
  return mutationOptions({
    mutationFn: async ({
      id,
      ...body
    }: {
      id: string;
      name: string;
      description?: string | null;
      color?: string | null;
    }) => {
      const res = await client<{ 200: WorkflowLabelModel }>({
        method: 'POST',
        url: '/api/v1/elsa/labels/{id}',
        path: { id },
        body,
        contentType: 'application/json',
      });
      return res.data;
    },
  });
}

export function deleteWorkflowLabelMutationOptions() {
  return mutationOptions({
    mutationFn: async (id: string) => {
      await client({
        method: 'DELETE',
        url: '/api/v1/elsa/labels/{id}',
        path: { id },
      });
    },
  });
}

export function definitionLabelsQueryOptions(definitionVersionId: string) {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/workflow-definitions/labels' }, definitionVersionId] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{ 200: ElsaListResponse<WorkflowLabelModel> | WorkflowLabelModel[] }>({
        method: 'GET',
        url: '/api/v1/elsa/workflow-definitions/{id}/labels',
        path: { id: definitionVersionId },
        signal,
      });
      const data = res.data;
      return Array.isArray(data) ? data : (data?.items ?? []);
    },
  });
}

export function updateDefinitionLabelsMutationOptions() {
  return mutationOptions({
    mutationFn: async ({ id, labelIds }: { id: string; labelIds: string[] }) => {
      await client({
        method: 'POST',
        url: '/api/v1/elsa/workflow-definitions/{id}/labels',
        path: { id },
        body: { labelIds },
        contentType: 'application/json',
      });
    },
  });
}

/* ------------------------------------------------------------------ *
 * Workflow Instances & Node Execution Telemetry Queries & Mutations
 * ------------------------------------------------------------------ */

export interface WorkflowInstancesListParams {
  pageNumber?: number;
  pageSize?: number;
  searchTerm?: string;
  status?: WorkflowStatusKey | string;
  subStatus?: WorkflowSubStatusKey | string;
  definitionId?: string;
}

export function workflowInstancesListQueryOptions(params: WorkflowInstancesListParams = {}) {
  const query: Record<string, unknown> = {
    Page: Math.max(0, (params.pageNumber ?? 1) - 1),
    PageSize: params.pageSize ?? 15,
  };
  if (params.searchTerm?.trim()) {
    query.SearchTerm = params.searchTerm.trim();
  }
  if (params.status) {
    query.Status = params.status;
  }
  if (params.subStatus) {
    query.SubStatus = params.subStatus;
  }
  if (params.definitionId) {
    query.DefinitionId = params.definitionId;
  }

  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/workflow-instances' }, query] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{
        200: { items: WorkflowInstanceSummary[]; totalCount: number | string };
      }>({
        method: 'GET',
        url: '/api/v1/elsa/workflow-instances',
        query,
        signal,
      });
      return res.data;
    },
  });
}

export function workflowInstanceDetailQueryOptions(id: string) {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/workflow-instances/detail' }, id] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{ 200: WorkflowInstanceModel }>({
        method: 'GET',
        url: '/api/v1/elsa/workflow-instances/{id}',
        path: { id },
        signal,
      });
      return normalizeWorkflowInstanceModel(res.data);
    },
  });
}

export function workflowInstanceVariablesQueryOptions(id: string) {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/workflow-instances/variables' }, id] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{ 200: ElsaListResponse<ResolvedVariableModel> }>({
        method: 'GET',
        url: '/api/v1/elsa/workflow-instances/{id}/variables',
        path: { id },
        signal,
      });
      return res.data;
    },
  });
}

export function updateWorkflowInstanceVariablesMutationOptions() {
  return mutationOptions({
    mutationFn: async ({
      id,
      variables,
    }: {
      id: string;
      variables: Array<{ id: string; value: unknown }>;
    }) => {
      const res = await client<{ 200: ElsaListResponse<ResolvedVariableModel> }>({
        method: 'POST',
        url: '/api/v1/elsa/workflow-instances/{id}/variables',
        path: { id },
        body: { variables },
        contentType: 'application/json',
      });
      return res.data;
    },
  });
}

export function workflowInstanceJournalQueryOptions(id: string, page = 0, pageSize = 200) {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/workflow-instances/journal' }, id, page, pageSize] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{
        200: { items: WorkflowExecutionLogRecord[]; totalCount?: number | string };
      }>({
        method: 'GET',
        url: '/api/v1/elsa/workflow-instances/{id}/journal',
        path: { id },
        query: { Page: page, PageSize: pageSize },
        signal,
      });
      return res.data;
    },
  });
}

export function activityExecutionSummariesQueryOptions(workflowInstanceId: string) {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/activity-execution-summaries/list' }, workflowInstanceId] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{ 200: ElsaListResponse<ActivityExecutionRecordSummary> }>({
        method: 'GET',
        url: '/api/v1/elsa/activity-execution-summaries/list',
        query: { WorkflowInstanceId: workflowInstanceId },
        signal,
      });
      return res.data;
    },
  });
}

export function activityExecutionsListQueryOptions(workflowInstanceId: string) {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/activity-executions/list' }, workflowInstanceId] as const,
    queryFn: async ({ signal }) => {
      const res = await client<{ 200: ElsaListResponse<ActivityExecutionRecord> }>({
        method: 'GET',
        url: '/api/v1/elsa/activity-executions/list',
        query: { WorkflowInstanceId: workflowInstanceId },
        signal,
      });
      return res.data;
    },
  });
}

export function cancelWorkflowInstanceMutationOptions() {
  return mutationOptions({
    mutationFn: async (id: string) => {
      await client({
        method: 'POST',
        url: '/api/v1/elsa/cancel/workflow-instances/{id}',
        path: { id },
      });
    },
  });
}

export function deleteWorkflowInstanceMutationOptions() {
  return mutationOptions({
    mutationFn: async (id: string) => {
      await client({
        method: 'DELETE',
        url: '/api/v1/elsa/workflow-instances/{id}',
        path: { id },
      });
    },
  });
}

export function bulkCancelWorkflowInstancesMutationOptions() {
  return mutationOptions({
    mutationFn: async (ids: string[]) => {
      await client({
        method: 'POST',
        url: '/api/v1/elsa/bulk-actions/cancel/workflow-instances',
        body: { ids },
        contentType: 'application/json',
      });
    },
  });
}

export function bulkDeleteWorkflowInstancesMutationOptions() {
  return mutationOptions({
    mutationFn: async (ids: string[]) => {
      await client({
        method: 'POST',
        url: '/api/v1/elsa/bulk-actions/delete/workflow-instances/by-id',
        body: { ids },
        contentType: 'application/json',
      });
    },
  });
}

export function resumeBookmarkMutationOptions() {
  return mutationOptions({
    mutationFn: async (payload: {
      bookmarkId?: string;
      activityTypeName?: string;
      workflowInstanceId?: string;
      correlationId?: string;
      input?: Record<string, unknown>;
    }) => {
      await client({
        method: 'POST',
        url: '/api/v1/elsa/bookmarks/resume',
        body: buildResumeBookmarkBody(payload),
        contentType: 'application/json',
      });
    },
  });
}

export function elsaDashboardOverviewQueryOptions() {
  return queryOptions({
    queryKey: [{ url: '/api/v1/elsa/dashboard/overview' }] as const,
    queryFn: async ({ signal }) => {
      const res = await elsaDashboardApiEndpointsDashboardOverviewEndpoint({ signal });
      return res.data as DashboardOverview;
    },
    staleTime: 30_000,
  });
}

/* ------------------------------------------------------------------ *
 * JavaScript Expression Type Definitions (.d.ts for Monaco IntelliSense)
 * ------------------------------------------------------------------ */

export function elsaJsTypeDefinitionsQueryOptions(
  workflowDefinitionId: string,
  variables: Array<{ id: string; name?: string; typeName?: string; value?: unknown }> = [],
) {
  const variablesSignature = variables
    .map((v) => `${v.id}:${v.name ?? ''}:${v.typeName ?? ''}`)
    .join('|');

  return queryOptions({
    queryKey: [
      {
        url: '/api/v1/elsa/scripting/javascript/type-definitions/{workflowDefinitionId}',
        workflowDefinitionId,
        variablesSignature,
      },
    ] as const,
    queryFn: async ({ signal }) => {
      try {
        const res = await client<{ 200: string; 204: string }>({
          method: 'POST',
          url: '/api/v1/elsa/scripting/javascript/type-definitions/{workflowDefinitionId}',
          path: { workflowDefinitionId },
          body: {
            variables: variables.map((v) => ({
              id: v.id,
              value: v.value ?? null,
            })),
          },
          responseType: 'text',
          headers: { Accept: 'text/plain' },
          security: [{ type: 'http', scheme: 'bearer' }],
          contentType: { request: 'application/json' },
          signal,
        });
        return typeof res.data === 'string' ? res.data : '';
      } catch {
        return '';
      }
    },
    enabled: Boolean(workflowDefinitionId),
    staleTime: 60_000,
  });
}
