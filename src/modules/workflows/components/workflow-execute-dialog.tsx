import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowDownToLine,
  ArrowUpFromLine,
  Braces,
  ExternalLink,
  Info,
  ListChecks,
  Play,
  Plus,
  Send,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/core/components/ui/dialog';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { Select } from '@/core/components/ui/select';
import { Switch } from '@/core/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/core/components/ui/tabs';
import { Textarea } from '@/core/components/ui/textarea';
import {
  dispatchWorkflowDefinitionMutationOptions,
  executeWorkflowDefinitionMutationOptions,
  workflowDefinitionByDefinitionIdQueryOptions,
} from '@/modules/workflows/api/elsa-api';
import {
  scopedWorkflowQueryOptions,
  useWorkflowInvalidate,
  useWorkflowScope,
} from '@/modules/workflows/hooks/use-workflow-module-state';
import type {
  ActivityIncident,
  InputDefinition,
  OutputDefinition,
  WorkflowExecuteResult,
  WorkflowExecutionVersionOption,
} from '@/modules/workflows/types/elsa.types';
import {
  normalizeInputDefinitions,
  normalizeOutputDefinitions,
} from '@/modules/workflows/utils/flowchart-mapper';
import {
  buildInputPayloadFromForm,
  buildOutputResultEntries,
  inferInputControlKind,
  isPersistableInputStorageDriver,
  parseJsonToFormState,
  resolveTypeLabel,
  type AdhocInputEntry,
  type AdhocInputValueKind,
} from '@/modules/workflows/utils/workflow-io-helpers';

interface WorkflowExecuteDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  definitionId: string;
  workflowName: string;
  inputs?: InputDefinition[];
  outputs?: OutputDefinition[];
  defaultVersionOptions?: WorkflowExecutionVersionOption;
}

interface LastRunSummary {
  mode: 'execute' | 'dispatch';
  workflowInstanceId?: string;
  status?: WorkflowExecuteResult['status'];
  subStatus?: WorkflowExecuteResult['subStatus'];
  input?: Record<string, unknown> | null;
  output?: Record<string, unknown> | null;
  incidents?: ActivityIncident[];
  sentInputs?: Record<string, unknown>;
}

export function WorkflowExecuteDialog({
  open,
  onOpenChange,
  definitionId,
  workflowName,
  inputs: inputsProp,
  outputs: outputsProp,
  defaultVersionOptions,
}: WorkflowExecuteDialogProps) {
  const navigate = useNavigate();
  const scope = useWorkflowScope();
  const invalidate = useWorkflowInvalidate();

  const initialVersion: WorkflowExecutionVersionOption =
    defaultVersionOptions ?? 'LatestOrPublished';
  const [versionOptions, setVersionOptions] =
    useState<WorkflowExecutionVersionOption>(initialVersion);

  const usePropIo = inputsProp !== undefined && versionOptions === initialVersion;
  const shouldFetchDefinition = open && Boolean(definitionId) && !usePropIo;
  const defQuery = useQuery({
    ...scopedWorkflowQueryOptions(
      scope,
      workflowDefinitionByDefinitionIdQueryOptions(definitionId, versionOptions),
    ),
    enabled: shouldFetchDefinition,
    staleTime: 30_000,
  });

  const defRaw = defQuery.data as
    | { inputs?: unknown; Inputs?: unknown; outputs?: unknown; Outputs?: unknown }
    | undefined;
  const resolvedInputs = useMemo(
    () =>
      normalizeInputDefinitions(
        (usePropIo ? inputsProp : undefined) ?? defRaw?.inputs ?? defRaw?.Inputs ?? [],
      ),
    [usePropIo, inputsProp, defRaw],
  );
  const resolvedOutputs = useMemo(
    () =>
      normalizeOutputDefinitions(
        (usePropIo ? outputsProp : undefined) ?? defRaw?.outputs ?? defRaw?.Outputs ?? [],
      ),
    [usePropIo, outputsProp, defRaw],
  );

  const [mode, setMode] = useState<'execute' | 'dispatch'>('execute');
  const [inputFormat, setInputFormat] = useState<'form' | 'json'>('form');
  const [correlationId, setCorrelationId] = useState('');
  const [formValues, setFormValues] = useState<Record<string, string>>({});
  const [touchedBooleans, setTouchedBooleans] = useState<Set<string>>(() => new Set());
  const [customEntries, setCustomEntries] = useState<AdhocInputEntry[]>([]);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [inputJson, setInputJson] = useState('{}');
  const [jsonError, setJsonError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<LastRunSummary | null>(null);

  useEffect(() => {
    if (!open) return;
    setVersionOptions(defaultVersionOptions ?? 'LatestOrPublished');
    setCorrelationId('');
    setFormValues({});
    setTouchedBooleans(new Set());
    setCustomEntries([]);
    setFieldErrors({});
    setInputJson('{}');
    setJsonError(null);
    setLastResult(null);
    setInputFormat('form');
  }, [open, definitionId, defaultVersionOptions]);

  const executeMut = useMutation({
    ...executeWorkflowDefinitionMutationOptions(),
    onSuccess: (result, variables) => {
      void invalidate('/api/v1/elsa/workflow-instances');
      const instanceId = result?.workflowInstanceId ?? result?.workflowState?.id;
      const status = result?.status ?? result?.workflowState?.status;
      const subStatus = result?.subStatus ?? result?.workflowState?.subStatus;
      setLastResult({
        mode: 'execute',
        workflowInstanceId: instanceId,
        status,
        subStatus,
        input: result?.input ?? null,
        output: result?.output ?? null,
        incidents: result?.incidents ?? [],
        sentInputs: variables.input,
      });
      toast.success('Workflow executed', {
        description: instanceId
          ? `Instance ${instanceId} (${subStatus ?? status ?? 'Finished'})`
          : undefined,
      });
    },
    onError: (err) => toast.error('Execution failed', { description: err.message }),
  });

  const dispatchMut = useMutation({
    ...dispatchWorkflowDefinitionMutationOptions(),
    onSuccess: (result, variables) => {
      void invalidate('/api/v1/elsa/workflow-instances');
      setLastResult({
        mode: 'dispatch',
        workflowInstanceId: result?.workflowInstanceId,
        sentInputs: variables.input,
      });
      toast.success('Workflow dispatched', {
        description: result?.workflowInstanceId
          ? `Queued instance ${result.workflowInstanceId}`
          : undefined,
      });
    },
    onError: (err) => toast.error('Dispatch failed', { description: err.message }),
  });

  const syncJsonFromFormState = (
    nextValues: Record<string, string>,
    nextTouched: ReadonlySet<string>,
    nextCustom: AdhocInputEntry[],
  ) => {
    const built = buildInputPayloadFromForm(
      resolvedInputs,
      nextValues,
      nextTouched,
      nextCustom,
    );
    if (Object.keys(built.fieldErrors).length === 0) {
      setInputJson(built.payload ? JSON.stringify(built.payload, null, 2) : '{}');
      setJsonError(null);
    }
  };

  const handleDeclaredFieldChange = (name: string, val: string) => {
    const nextValues = { ...formValues, [name]: val };
    setFormValues(nextValues);
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    syncJsonFromFormState(nextValues, touchedBooleans, customEntries);
  };

  const handleDeclaredBoolChange = (name: string, checked: boolean) => {
    const nextValues = { ...formValues, [name]: checked ? 'true' : 'false' };
    const nextTouched = new Set(touchedBooleans);
    nextTouched.add(name);
    setFormValues(nextValues);
    setTouchedBooleans(nextTouched);
    syncJsonFromFormState(nextValues, nextTouched, customEntries);
  };

  const handleResetDeclaredBool = (name: string) => {
    const nextValues = { ...formValues };
    delete nextValues[name];
    const nextTouched = new Set(touchedBooleans);
    nextTouched.delete(name);
    setFormValues(nextValues);
    setTouchedBooleans(nextTouched);
    syncJsonFromFormState(nextValues, nextTouched, customEntries);
  };

  const handleAddCustomEntry = () => {
    const nextCustom: AdhocInputEntry[] = [
      ...customEntries,
      {
        id: `field_${Date.now()}_${customEntries.length}`,
        key: '',
        kind: 'string',
        value: '',
      },
    ];
    setCustomEntries(nextCustom);
  };

  const handleUpdateCustomEntry = (id: string, patch: Partial<AdhocInputEntry>) => {
    const nextCustom = customEntries.map((entry) =>
      entry.id === id ? { ...entry, ...patch } : entry,
    );
    setCustomEntries(nextCustom);
    if (fieldErrors[`custom:${id}`]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[`custom:${id}`];
        return next;
      });
    }
    syncJsonFromFormState(formValues, touchedBooleans, nextCustom);
  };

  const handleRemoveCustomEntry = (id: string) => {
    const nextCustom = customEntries.filter((entry) => entry.id !== id);
    setCustomEntries(nextCustom);
    syncJsonFromFormState(formValues, touchedBooleans, nextCustom);
  };

  const handleFormatSwitch = (nextFormat: string) => {
    if (nextFormat !== 'form' && nextFormat !== 'json') return;
    if (nextFormat === inputFormat) return;

    if (nextFormat === 'json') {
      const built = buildInputPayloadFromForm(
        resolvedInputs,
        formValues,
        touchedBooleans,
        customEntries,
      );
      if (Object.keys(built.fieldErrors).length > 0) {
        setFieldErrors(built.fieldErrors);
        return;
      }
      setFieldErrors({});
      setJsonError(null);
      setInputJson(built.payload ? JSON.stringify(built.payload, null, 2) : '{}');
      setInputFormat('json');
      return;
    }

    const parsed = parseJsonToFormState(inputJson, resolvedInputs);
    if (!parsed.ok) {
      setJsonError(parsed.error);
      return;
    }
    setJsonError(null);
    setFieldErrors({});
    setFormValues(parsed.formValues);
    setTouchedBooleans(parsed.touchedBooleans);
    setCustomEntries(parsed.customEntries);
    setInputFormat('form');
  };

  const handleFormatJsonPretty = () => {
    const parsed = parseJsonToFormState(inputJson, resolvedInputs);
    if (!parsed.ok) {
      setJsonError(parsed.error);
      return;
    }
    setJsonError(null);
    const trimmed = inputJson.trim();
    if (!trimmed) {
      setInputJson('{}');
      return;
    }
    setInputJson(JSON.stringify(JSON.parse(trimmed), null, 2));
  };

  const handleRun = () => {
    setJsonError(null);
    setFieldErrors({});

    let parsedInput: Record<string, unknown> | undefined;

    if (inputFormat === 'form') {
      const built = buildInputPayloadFromForm(
        resolvedInputs,
        formValues,
        touchedBooleans,
        customEntries,
      );
      if (Object.keys(built.fieldErrors).length > 0) {
        setFieldErrors(built.fieldErrors);
        return;
      }
      parsedInput = built.payload;
      setInputJson(parsedInput ? JSON.stringify(parsedInput, null, 2) : '{}');
    } else {
      const trimmed = inputJson.trim();
      if (trimmed && trimmed !== '{}') {
        try {
          const parsed: unknown = JSON.parse(trimmed);
          if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
            setJsonError('Input must be a JSON object.');
            return;
          }
          parsedInput = parsed as Record<string, unknown>;
        } catch {
          setJsonError('Invalid JSON syntax in Input payload.');
          return;
        }
      }
    }

    const payload = {
      definitionId,
      versionOptions,
      correlationId: correlationId.trim() || undefined,
      input: parsedInput,
    };

    if (mode === 'execute') {
      executeMut.mutate(payload);
    } else {
      dispatchMut.mutate(payload);
    }
  };

  const nonPersistableInputNames = useMemo(
    () =>
      resolvedInputs
        .filter((def) => !isPersistableInputStorageDriver(def.storageDriverType))
        .map((def) => def.name ?? '')
        .filter(Boolean),
    [resolvedInputs],
  );

  const hasAdhocCustomKeys = useMemo(
    () => customEntries.some((entry) => entry.key.trim().length > 0),
    [customEntries],
  );

  const persistedInputEntries = useMemo(
    () => Object.entries(lastResult?.input ?? {}),
    [lastResult],
  );

  const outputEntries = useMemo(
    () =>
      lastResult?.mode === 'execute'
        ? buildOutputResultEntries(resolvedOutputs, lastResult.output)
        : [],
    [lastResult, resolvedOutputs],
  );

  const isPending = executeMut.isPending || dispatchMut.isPending;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] max-w-xl flex-col overflow-hidden p-0">
        <DialogHeader className="shrink-0 border-b border-border/60 px-6 pt-5 pb-3">
          <DialogTitle>Run Workflow: {workflowName}</DialogTitle>
          <DialogDescription>
            Execute synchronously or dispatch asynchronously using the structured UI Form or raw
            JSON Payload.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-6 py-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <div className="space-y-1.5">
              <Label className="text-xs">Run Mode</Label>
              <Select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'execute' | 'dispatch')}
              >
                <option value="execute">Execute Synchronously</option>
                <option value="dispatch">Dispatch to Queue (Async)</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Target Version</Label>
              <Select
                value={versionOptions}
                onChange={(e) =>
                  setVersionOptions(e.target.value as WorkflowExecutionVersionOption)
                }
              >
                <option value="LatestOrPublished">Published or Latest</option>
                <option value="Published">Published</option>
                <option value="Latest">Latest (incl. Draft)</option>
                <option value="Draft">Draft Only</option>
              </Select>
            </div>

            <div className="space-y-1.5">
              <Label className="text-xs">Correlation ID</Label>
              <Input
                value={correlationId}
                onChange={(e) => setCorrelationId(e.target.value)}
                placeholder="Optional correlation key"
                className="font-mono text-xs"
              />
            </div>
          </div>

          {/* Dual Format Input Selector: UI Form vs JSON Payload */}
          <Tabs value={inputFormat} onValueChange={handleFormatSwitch} className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <ArrowDownToLine className="size-3.5 text-primary" />
                <Label className="text-xs font-semibold text-foreground">Workflow Inputs</Label>
                <Badge variant="outline" className="px-1.5 py-0 text-[10px] tabular">
                  {resolvedInputs.length} declared
                </Badge>
              </div>

              <TabsList className="h-8">
                <TabsTrigger
                  value="form"
                  data-testid="execute-format-form"
                  className="gap-1.5 px-2.5 text-[11px]"
                >
                  <ListChecks className="size-3.5" />
                  UI Form
                </TabsTrigger>
                <TabsTrigger
                  value="json"
                  data-testid="execute-format-json"
                  className="gap-1.5 px-2.5 text-[11px]"
                >
                  <Braces className="size-3.5" />
                  JSON Payload
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="form" className="mt-0 space-y-3">
              {defQuery.isLoading ? (
                <div className="rounded-xl border border-border/70 bg-muted/25 p-4 text-center text-xs text-muted-foreground">
                  Loading workflow input/output definitions...
                </div>
              ) : resolvedInputs.length > 0 ? (
                <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
                  {resolvedInputs.map((def) => {
                    const key = def.name ?? '';
                    const controlKind = inferInputControlKind(def);
                    const typeLabel = resolveTypeLabel(def.type);
                    const val = formValues[key] ?? '';
                    const err = fieldErrors[key];
                    const boolTouched = touchedBooleans.has(key);

                    return (
                      <div
                        key={key}
                        className="space-y-1.5 border-t border-border/50 pt-2.5 first:border-0 first:pt-0"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <Label htmlFor={`run-input-${key}`} className="text-xs font-medium text-foreground">
                              {def.displayName || key}
                            </Label>
                            {def.displayName && def.displayName !== key ? (
                              <span className="font-mono text-[10px] text-muted-foreground">
                                {key}
                              </span>
                            ) : null}
                          </div>
                          <Badge variant="outline" className="px-1.5 py-0 font-mono text-[9px]">
                            {typeLabel}
                          </Badge>
                        </div>

                        {controlKind === 'boolean' ? (
                          <div className="flex items-center justify-between rounded-lg border border-border/70 bg-card px-2.5 py-1.5">
                            <div className="flex items-center gap-2 text-xs">
                              <span className="text-muted-foreground">
                                {!boolTouched
                                  ? 'Not set (omitted)'
                                  : val === 'true'
                                    ? 'True'
                                    : 'False'}
                              </span>
                              {boolTouched ? (
                                <button
                                  type="button"
                                  onClick={() => handleResetDeclaredBool(key)}
                                  className="text-[10px] text-primary hover:underline"
                                >
                                  Clear
                                </button>
                              ) : null}
                            </div>
                            <Switch
                              id={`run-input-${key}`}
                              checked={val === 'true'}
                              onCheckedChange={(checked) => handleDeclaredBoolChange(key, checked)}
                            />
                          </div>
                        ) : controlKind === 'json' || controlKind === 'textarea' ? (
                          <Textarea
                            id={`run-input-${key}`}
                            rows={3}
                            value={val}
                            onChange={(e) => handleDeclaredFieldChange(key, e.target.value)}
                            placeholder={
                              controlKind === 'json'
                                ? '{ "key": "value" }'
                                : def.description || `Enter ${def.displayName || key}`
                            }
                            className={controlKind === 'json' ? 'font-mono text-xs' : 'text-xs'}
                          />
                        ) : controlKind === 'datetime' ? (
                          <div className="flex gap-1.5">
                            <Input
                              id={`run-input-${key}`}
                              value={val}
                              onChange={(e) => handleDeclaredFieldChange(key, e.target.value)}
                              placeholder="2026-11-18T12:00:00Z"
                              className="h-8 font-mono text-xs"
                            />
                            <Button
                              type="button"
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                handleDeclaredFieldChange(key, new Date().toISOString())
                              }
                              className="h-8 shrink-0 px-2.5 text-[11px]"
                            >
                              Now
                            </Button>
                          </div>
                        ) : controlKind === 'integer' || controlKind === 'decimal' ? (
                          <Input
                            id={`run-input-${key}`}
                            type="number"
                            step={controlKind === 'decimal' ? 'any' : '1'}
                            value={val}
                            onChange={(e) => handleDeclaredFieldChange(key, e.target.value)}
                            placeholder={def.description || '0'}
                            className="h-8 font-mono text-xs"
                          />
                        ) : (
                          <Input
                            id={`run-input-${key}`}
                            type="text"
                            value={val}
                            onChange={(e) => handleDeclaredFieldChange(key, e.target.value)}
                            placeholder={def.description || `Enter ${def.displayName || key}`}
                            className="h-8 text-xs"
                          />
                        )}

                        {def.description ? (
                          <p className="text-[10px] text-muted-foreground">{def.description}</p>
                        ) : null}
                        {err ? <p className="text-[11px] text-destructive">{err}</p> : null}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border/80 bg-muted/20 p-3.5 text-center">
                  <p className="text-xs font-medium text-foreground">
                    No workflow inputs declared on this definition
                  </p>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Add ad-hoc key-value fields below, switch to JSON Payload, or declare inputs in
                    the Studio I/O tab.
                  </p>
                </div>
              )}

              {/* Custom Ad-Hoc Fields inside UI Form */}
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-muted-foreground">
                    Custom / Extra Fields ({customEntries.length})
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={handleAddCustomEntry}
                    className="h-7 px-2 text-[11px]"
                  >
                    <Plus className="size-3" />
                    Add Field
                  </Button>
                </div>

                {customEntries.map((entry) => {
                  const customErr = fieldErrors[`custom:${entry.id}`];
                  return (
                    <div
                      key={entry.id}
                      className="space-y-1.5 rounded-lg border border-border/70 bg-background/60 p-2"
                    >
                      <div className="flex flex-wrap items-center gap-1.5">
                        <Input
                          value={entry.key}
                          onChange={(e) =>
                            handleUpdateCustomEntry(entry.id, { key: e.target.value })
                          }
                          placeholder="Key"
                          className="h-8 min-w-[110px] flex-1 font-mono text-xs"
                        />
                        <Select
                          value={entry.kind}
                          onChange={(e) => {
                            const nextKind = e.target.value as AdhocInputValueKind;
                            handleUpdateCustomEntry(entry.id, {
                              kind: nextKind,
                              value: nextKind === 'boolean' ? 'false' : entry.value,
                            });
                          }}
                          className="h-8 w-[96px] text-xs"
                        >
                          <option value="string">String</option>
                          <option value="number">Number</option>
                          <option value="boolean">Boolean</option>
                          <option value="json">JSON</option>
                        </Select>
                        {entry.kind === 'boolean' ? (
                          <div className="flex h-8 min-w-[92px] items-center justify-between gap-2 rounded-md border border-input bg-card px-2">
                            <span className="text-[11px] text-muted-foreground">
                              {entry.value === 'true' ? 'True' : 'False'}
                            </span>
                            <Switch
                              checked={entry.value === 'true'}
                              onCheckedChange={(checked) =>
                                handleUpdateCustomEntry(entry.id, {
                                  value: checked ? 'true' : 'false',
                                })
                              }
                            />
                          </div>
                        ) : (
                          <Input
                            type={entry.kind === 'number' ? 'number' : 'text'}
                            value={entry.value}
                            onChange={(e) =>
                              handleUpdateCustomEntry(entry.id, { value: e.target.value })
                            }
                            placeholder={entry.kind === 'json' ? '{"a":1}' : 'Value'}
                            className={`h-8 min-w-[130px] flex-[1.4] text-xs ${
                              entry.kind === 'json' || entry.kind === 'number' ? 'font-mono' : ''
                            }`}
                          />
                        )}
                        <Button
                          type="button"
                          size="icon-sm"
                          variant="ghost"
                          aria-label="Remove custom input field"
                          onClick={() => handleRemoveCustomEntry(entry.id)}
                          className="size-8 shrink-0 text-muted-foreground hover:text-destructive"
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </div>
                      {customErr ? (
                        <p className="text-[11px] text-destructive">{customErr}</p>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            </TabsContent>

            {/* Old Design: Raw JSON Payload */}
            <TabsContent value="json" className="mt-0 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor="execute-json-payload" className="text-xs text-muted-foreground">
                  Input Payload (JSON)
                </Label>
                <div className="flex items-center gap-1">
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={handleFormatJsonPretty}
                    className="h-6 px-2 text-[10px]"
                  >
                    Format
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    onClick={() => {
                      setInputJson('{}');
                      setJsonError(null);
                    }}
                    className="h-6 px-2 text-[10px]"
                  >
                    Clear
                  </Button>
                </div>
              </div>
              <Textarea
                id="execute-json-payload"
                rows={6}
                value={inputJson}
                onChange={(e) => {
                  setInputJson(e.target.value);
                  if (jsonError) setJsonError(null);
                }}
                className="font-mono text-xs"
              />
              {jsonError ? <p className="text-xs text-destructive">{jsonError}</p> : null}
              <p className="text-[10px] text-muted-foreground">
                Sent to Elsa as <code className="font-mono">{'{ input: <this JSON object>, versionOptions }'}</code>.
              </p>
            </TabsContent>
          </Tabs>

          {nonPersistableInputNames.length > 0 || hasAdhocCustomKeys ? (
            <div className="flex items-start gap-2 rounded-xl border border-warning/40 bg-warning/10 p-2.5 text-[11px] text-foreground">
              <Info className="mt-0.5 size-3.5 shrink-0 text-warning" />
              <div className="space-y-0.5">
                <p className="font-medium">Instance state persistence notice</p>
                <p className="text-muted-foreground">
                  Elsa persists inputs into <code className="font-mono">workflowState.input</code> only
                  when declared in Workflow I/O with <strong className="text-foreground">Workflow Instance</strong>{' '}
                  storage. Undeclared or memory-only keys ({[...nonPersistableInputNames, ...(hasAdhocCustomKeys ? ['ad-hoc fields'] : [])].join(', ')}) are available during execution via{' '}
                  <code className="font-mono">getInput(&apos;key&apos;)</code> but are omitted from saved instance state.
                </p>
              </div>
            </div>
          ) : null}

          {/* Declared Outputs Overview */}
          {resolvedOutputs.length > 0 ? (
            <div className="space-y-1.5 rounded-xl border border-border/70 bg-muted/25 p-3">
              <div className="flex items-center gap-1.5">
                <ArrowUpFromLine className="size-3.5 text-success" />
                <span className="text-xs font-semibold text-foreground">
                  Expected Outputs ({resolvedOutputs.length})
                </span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {resolvedOutputs.map((out) => (
                  <Badge
                    key={out.name ?? ''}
                    variant="outline"
                    className="gap-1 bg-card font-mono text-[10px]"
                  >
                    <span>{out.displayName || out.name}</span>
                    <span className="text-muted-foreground">({resolveTypeLabel(out.type)})</span>
                  </Badge>
                ))}
              </div>
            </div>
          ) : null}

          {/* Execution Instance & Returned Outputs */}
          {lastResult ? (
            <div
              className={`space-y-2.5 rounded-xl border p-3 text-xs ${
                lastResult.subStatus === 'Faulted'
                  ? 'border-destructive/40 bg-destructive/10'
                  : lastResult.subStatus === 'Suspended'
                    ? 'border-warning/40 bg-warning/10'
                    : 'border-success/40 bg-success/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-medium text-foreground">
                      {lastResult.mode === 'execute' ? 'Executed instance' : 'Queued instance'}
                    </span>
                    {lastResult.subStatus || lastResult.status ? (
                      <Badge
                        variant={
                          lastResult.subStatus === 'Faulted'
                            ? 'destructive'
                            : lastResult.subStatus === 'Suspended'
                              ? 'warning'
                              : 'success'
                        }
                        className="px-1.5 py-0 text-[9px]"
                      >
                        {lastResult.subStatus ?? lastResult.status}
                      </Badge>
                    ) : null}
                  </div>
                  {lastResult.workflowInstanceId ? (
                    <p className="truncate font-mono text-[11px] text-muted-foreground">
                      {lastResult.workflowInstanceId}
                    </p>
                  ) : null}
                </div>

                {lastResult.workflowInstanceId ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => {
                      onOpenChange(false);
                      void navigate({
                        to: '/$moduleId/$menuId',
                        params: { moduleId: 'workflows', menuId: 'running' },
                        search: { inspectId: lastResult.workflowInstanceId },
                      });
                    }}
                  >
                    <ExternalLink className="size-3.5" />
                    Inspect Run
                  </Button>
                ) : null}
              </div>

              {lastResult.mode === 'execute' && persistedInputEntries.length > 0 ? (
                <div className="space-y-1.5 rounded-lg border border-border/70 bg-card p-2.5">
                  <p className="text-[11px] font-semibold text-foreground">
                    Persisted Workflow Inputs ({persistedInputEntries.length})
                  </p>
                  <div className="space-y-1.5">
                    {persistedInputEntries.map(([k, val]) => (
                      <div
                        key={k}
                        className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border/60 bg-background/70 px-2 py-1.5 text-[11px]"
                      >
                        <span className="font-mono font-medium text-foreground">{k}</span>
                        <span className="max-w-full break-all font-mono text-foreground">
                          {val === null || val === undefined
                            ? 'null'
                            : typeof val === 'string'
                              ? val
                              : JSON.stringify(val)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : lastResult.mode === 'execute' &&
                lastResult.sentInputs &&
                Object.keys(lastResult.sentInputs).length > 0 ? (
                <div className="rounded-lg border border-border/70 bg-card/90 p-2.5 text-[11px] text-muted-foreground">
                  Sent {Object.keys(lastResult.sentInputs).length} runtime input(s) (
                  <span className="font-mono text-foreground">
                    {Object.keys(lastResult.sentInputs).join(', ')}
                  </span>
                  ); <code className="font-mono">workflowState.input</code> is empty because those
                  keys are not declared with <strong className="text-foreground">Workflow Instance</strong>{' '}
                  storage on this version.
                </div>
              ) : null}

              {lastResult.mode === 'execute' && outputEntries.length > 0 ? (
                <div className="space-y-1.5 rounded-lg border border-border/70 bg-card p-2.5">
                  <p className="text-[11px] font-semibold text-foreground">Workflow Outputs</p>
                  <div className="space-y-1.5">
                    {outputEntries.map((entry) => (
                      <div
                        key={entry.name}
                        className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border/60 bg-background/70 px-2 py-1.5 text-[11px]"
                      >
                        <div className="flex min-w-0 items-center gap-1.5">
                          <span className="font-medium text-foreground">{entry.displayName}</span>
                          {entry.displayName !== entry.name ? (
                            <span className="font-mono text-[10px] text-muted-foreground">
                              {entry.name}
                            </span>
                          ) : null}
                          <Badge variant="outline" className="px-1 py-0 font-mono text-[9px]">
                            {entry.type}
                          </Badge>
                        </div>
                        <span className="max-w-full break-all font-mono text-foreground">
                          {!entry.hasValue
                            ? '—'
                            : typeof entry.value === 'string'
                              ? entry.value
                              : JSON.stringify(entry.value)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : null}

              {lastResult.mode === 'execute' && (lastResult.incidents?.length ?? 0) > 0 ? (
                <div className="space-y-1.5 rounded-lg border border-destructive/40 bg-destructive/10 p-2.5">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-destructive">
                    <AlertTriangle className="size-3.5" />
                    <span>Incidents ({lastResult.incidents?.length ?? 0})</span>
                  </div>
                  <div className="space-y-1">
                    {lastResult.incidents?.map((inc, idx) => (
                      <p key={`${inc.activityId ?? idx}`} className="text-[11px] text-foreground">
                        {inc.message || inc.activityId}
                      </p>
                    ))}
                  </div>
                </div>
              ) : null}
            </div>
          ) : null}
        </div>

        <DialogFooter className="shrink-0 border-t border-border/60 px-6 pt-3 pb-5">
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={isPending}>
            Close
          </Button>
          <Button onClick={handleRun} disabled={isPending}>
            {mode === 'execute' ? <Play className="size-3.5" /> : <Send className="size-3.5" />}
            {isPending ? 'Running...' : mode === 'execute' ? 'Execute Now' : 'Dispatch'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
