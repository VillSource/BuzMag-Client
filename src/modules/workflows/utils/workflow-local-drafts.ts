import { del, get, keys, set } from 'idb-keyval';
import type { WorkflowTenantScope } from '@/modules/workflows/hooks/use-workflow-module-state';
import type {
  ElsaWorkflowKind,
  WorkflowStudioDraftState,
} from '@/modules/workflows/types/elsa.types';

export interface WorkflowLocalDraftRecord {
  draftKey: string;
  workflowKey: string;
  definitionId: string;
  name: string;
  workflowKind?: ElsaWorkflowKind;
  baseVersion: number;
  baseVersionId: string;
  baseUpdatedAt?: string | null;
  acknowledgedServerVersionId?: string | null;
  savedAt: string;
  nodeCount: number;
  draft: WorkflowStudioDraftState;
}

function scopePrefix(scope: WorkflowTenantScope): string {
  return `wf-draft:${scope.tenantId ?? 'none'}:${scope.effectiveUserId}:`;
}

export function makeWorkflowDraftKey(
  workflowId: string,
  requestedVersionNum?: number | null,
): string {
  if (workflowId === 'new') return 'new';
  return requestedVersionNum ? `${workflowId}:v${requestedVersionNum}` : workflowId;
}

export function workflowLocalDraftsQueryKey(scope: WorkflowTenantScope) {
  return ['workflows', 'local-drafts', scope.tenantId ?? 'none', scope.effectiveUserId] as const;
}

export async function getWorkflowLocalDraft(
  scope: WorkflowTenantScope,
  draftKey: string,
): Promise<WorkflowLocalDraftRecord | null> {
  try {
    const raw = await get<WorkflowLocalDraftRecord>(scopePrefix(scope) + draftKey);
    return raw ?? null;
  } catch {
    return null;
  }
}

export async function saveWorkflowLocalDraft(
  scope: WorkflowTenantScope,
  record: WorkflowLocalDraftRecord,
): Promise<void> {
  await set(scopePrefix(scope) + record.draftKey, record);
}

export async function deleteWorkflowLocalDraft(
  scope: WorkflowTenantScope,
  draftKey: string,
): Promise<void> {
  await del(scopePrefix(scope) + draftKey).catch(() => undefined);
}

export async function listWorkflowLocalDrafts(
  scope: WorkflowTenantScope,
): Promise<WorkflowLocalDraftRecord[]> {
  try {
    const prefix = scopePrefix(scope);
    const allKeys = await keys();
    const matchingKeys = allKeys.filter(
      (k): k is string => typeof k === 'string' && k.startsWith(prefix),
    );
    const loaded = await Promise.all(matchingKeys.map((k) => get<WorkflowLocalDraftRecord>(k)));
    return loaded
      .filter((item): item is WorkflowLocalDraftRecord => Boolean(item && item.draft))
      .sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
  } catch {
    return [];
  }
}
