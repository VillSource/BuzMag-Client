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

const keyMutationQueue = new Map<string, Promise<void>>();

function enqueueKeyOp(fullKey: string, op: () => Promise<void>): Promise<void> {
  const prev = keyMutationQueue.get(fullKey) ?? Promise.resolve();
  const next = prev.catch(() => undefined).then(op);
  keyMutationQueue.set(fullKey, next);
  void next.finally(() => {
    if (keyMutationQueue.get(fullKey) === next) {
      keyMutationQueue.delete(fullKey);
    }
  });
  return next;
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

export function workflowLocalDraftEntryQueryKey(scope: WorkflowTenantScope, draftKey: string) {
  return [
    'workflows',
    'local-draft-entry',
    scope.tenantId ?? 'none',
    scope.effectiveUserId,
    draftKey,
  ] as const;
}

export async function getWorkflowLocalDraft(
  scope: WorkflowTenantScope,
  draftKey: string,
): Promise<WorkflowLocalDraftRecord | null> {
  const fullKey = scopePrefix(scope) + draftKey;
  await (keyMutationQueue.get(fullKey) ?? Promise.resolve()).catch(() => undefined);
  try {
    const raw = await get<WorkflowLocalDraftRecord>(fullKey);
    return raw ?? null;
  } catch {
    return null;
  }
}

export async function saveWorkflowLocalDraft(
  scope: WorkflowTenantScope,
  record: WorkflowLocalDraftRecord,
): Promise<void> {
  const fullKey = scopePrefix(scope) + record.draftKey;
  await enqueueKeyOp(fullKey, () => set(fullKey, record));
}

export async function deleteWorkflowLocalDraft(
  scope: WorkflowTenantScope,
  draftKey: string,
): Promise<void> {
  const fullKey = scopePrefix(scope) + draftKey;
  await enqueueKeyOp(fullKey, () => del(fullKey).catch(() => undefined));
}

export async function deleteWorkflowLocalDraftsForWorkflow(
  scope: WorkflowTenantScope,
  definitionId: string,
): Promise<string[]> {
  if (!definitionId) return [];
  const all = await listWorkflowLocalDrafts(scope);
  const matched = all.filter(
    (item) =>
      item.workflowKey === definitionId ||
      item.definitionId === definitionId ||
      item.draftKey === definitionId ||
      item.draftKey.startsWith(`${definitionId}:`),
  );
  await Promise.all(matched.map((item) => deleteWorkflowLocalDraft(scope, item.draftKey)));
  return matched.map((item) => item.draftKey);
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
