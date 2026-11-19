import { getWorkflowActivityConfig } from '@/core/registries/workflow-activity-registry';
import type { ActivityDescriptor, ActivityStatusKey, ElsaFlowchartActivity } from '@/modules/workflows/types/elsa.types';
import {
  getActivityProp,
  isVariableObject,
  isWrappedInputValue,
  resolveInputExpressionName,
} from '@/modules/workflows/utils/flowchart-mapper';

export const KIND_ACCENT: Record<string, string> = {
  Trigger: 'bg-success/15 text-success border-success/30',
  Task: 'bg-primary/12 text-primary border-primary/25',
  Job: 'bg-warning/15 text-warning border-warning/30',
  Action: 'bg-muted text-muted-foreground border-border',
};

export const EXEC_RING: Record<ActivityStatusKey, string> = {
  Completed: 'border-success/75 ring-1 ring-success/25',
  Running: 'border-primary ring-2 ring-primary/35 animate-pulse-ring',
  Faulted: 'border-destructive ring-2 ring-destructive/30',
  Canceled: 'border-warning/70 ring-1 ring-warning/20',
  Pending: 'border-dashed border-border opacity-75',
};

export const EXEC_BADGE: Record<
  ActivityStatusKey,
  'success' | 'info' | 'destructive' | 'warning' | 'outline'
> = {
  Completed: 'success',
  Running: 'info',
  Faulted: 'destructive',
  Canceled: 'warning',
  Pending: 'outline',
};

export function summarizeActivityInputs(
  activity: ElsaFlowchartActivity,
  descriptor?: ActivityDescriptor,
  limit = 2,
): Array<{ key: string; summary: string }> {
  const items: Array<{ key: string; summary: string }> = [];
  const rawInputs = descriptor?.inputs ?? [];
  const priorityKeys = getWorkflowActivityConfig(descriptor?.typeName || activity.type)?.previewInputKeys;
  const inputs = priorityKeys?.length
    ? [...rawInputs].sort((a, b) => {
        const idxA = priorityKeys.indexOf(a.name ?? '');
        const idxB = priorityKeys.indexOf(b.name ?? '');
        const rankA = idxA === -1 ? Number.MAX_SAFE_INTEGER : idxA;
        const rankB = idxB === -1 ? Number.MAX_SAFE_INTEGER : idxB;
        return rankA - rankB;
      })
    : rawInputs;

  for (const input of inputs) {
    if (!input.name || input.isBrowsable === false) continue;
    const raw = getActivityProp(activity, input.name);
    if (raw === undefined || raw === null || raw === '') continue;

    if (isWrappedInputValue(raw)) {
      const val = raw.expression?.value;
      if (val === undefined || val === null || val === '') continue;
      if (raw.expression?.type === 'Variable') {
        const varLabel = isVariableObject(val) ? val.name || val.id || 'Variable' : String(val);
        items.push({ key: input.displayName || input.name, summary: `$${varLabel}` });
      } else if (raw.expression?.type === 'Input') {
        const inputLabel = resolveInputExpressionName(val) || (typeof val === 'object' ? JSON.stringify(val) : String(val));
        items.push({ key: input.displayName || input.name, summary: `in:${inputLabel}` });
      } else {
        const formatted = typeof val === 'object' ? JSON.stringify(val) : String(val);
        items.push({ key: input.displayName || input.name, summary: formatted });
      }
    } else if (isVariableObject(raw)) {
      items.push({
        key: input.displayName || input.name,
        summary: `$${raw.name || raw.id || 'Variable'}`,
      });
    } else if (Array.isArray(raw)) {
      items.push({ key: input.displayName || input.name, summary: `${raw.length} item(s)` });
    } else {
      items.push({ key: input.displayName || input.name, summary: String(raw) });
    }

    if (items.length >= limit) break;
  }

  return items;
}
