import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, ChevronRight, Copy, Info, Lightbulb, Plus, Trash2 } from 'lucide-react';
import { CodeEditorField } from '@/core/components/code-editor';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Select } from '@/core/components/ui/select';
import { Switch } from '@/core/components/ui/switch';
import {
  getWorkflowActivityConfig,
  type WorkflowActivityConfig,
  type WorkflowActivityOutputConfig,
} from '@/core/registries/workflow-activity-registry';
import {
  activityPropertyOptionsQueryOptions,
  workflowDefinitionsListQueryOptions,
} from '@/modules/workflows/api/elsa-api';
import {
  ELSA_JS_HELPER_HINT,
  useElsaJsTypeDefinitions,
} from '@/modules/workflows/hooks/use-elsa-js-types';
import {
  scopedWorkflowQueryOptions,
  useWorkflowScope,
} from '@/modules/workflows/hooks/use-workflow-module-state';
import type {
  ActivityDescriptor,
  ActivityOptionItem,
  CommitStrategyDescriptor,
  ElsaBoundOutput,
  ElsaFlowchartActivity,
  ElsaFlowSwitchCase,
  ElsaWrappedInput,
  ExpressionDescriptorModel,
  InputDefinition,
  InputDescriptor,
  LogPersistenceStrategyDescriptor,
  OutputDefinition,
  OutputDescriptor,
  VariableDefinition,
} from '@/modules/workflows/types/elsa.types';
import {
  buildInputExpressionValue,
  buildVariableExpressionValue,
  getActivityProp,
  readBoundOutput,
  readFlowSwitchCases,
  readForkBranches,
  readWrappedInput,
  resolveInputExpressionName,
  resolveVariableRef,
  setActivityProp,
} from '@/modules/workflows/utils/flowchart-mapper';
import {
  mergeSerializableSyntaxes,
  resolveTypeLabel,
} from '@/modules/workflows/utils/workflow-io-helpers';

interface ActivityPropertyFormProps {
  activity: ElsaFlowchartActivity;
  descriptor?: ActivityDescriptor;
  workflowDefinitionId?: string;
  variables: VariableDefinition[];
  workflowInputs?: InputDefinition[];
  workflowOutputs?: OutputDefinition[];
  expressionDescriptors: ExpressionDescriptorModel[];
  commitStrategies: CommitStrategyDescriptor[];
  logPersistenceStrategies: LogPersistenceStrategyDescriptor[];
  readOnly?: boolean;
  embedded?: boolean;
  hideLifecycleSwitches?: boolean;
  onChange: (nextActivity: ElsaFlowchartActivity) => void;
  onClone?: () => void;
}

function extractInlineOptions(input: InputDescriptor): ActivityOptionItem[] {
  const specs = input.uiSpecifications as
    | { dropdown?: { selectList?: { items?: unknown } } }
    | null
    | undefined;
  const rawItems = specs?.dropdown?.selectList?.items;
  if (!Array.isArray(rawItems)) return [];
  return rawItems
    .map((item) => {
      if (typeof item === 'string') return { text: item, value: item };
      if (typeof item === 'object' && item !== null) {
        const rec = item as { text?: unknown; label?: unknown; value?: unknown };
        const value = String(rec.value ?? rec.text ?? '');
        const text = String(rec.text ?? rec.label ?? value);
        return value ? { text, value } : null;
      }
      return null;
    })
    .filter((x): x is ActivityOptionItem => x !== null);
}

function DynamicDropdownField({
  activityTypeName,
  input,
  value,
  disabled,
  onChange,
}: {
  activityTypeName: string;
  input: InputDescriptor;
  value: string;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
}) {
  const scope = useWorkflowScope();
  const inlineOptions = useMemo(() => extractInlineOptions(input), [input]);
  const propName = input.name ?? '';

  const optionsQuery = useQuery({
    ...scopedWorkflowQueryOptions(
      scope,
      activityPropertyOptionsQueryOptions(activityTypeName, propName),
    ),
    enabled: Boolean(activityTypeName && propName && inlineOptions.length === 0),
  });

  const options = inlineOptions.length > 0 ? inlineOptions : (optionsQuery.data ?? []);

  if (options.length === 0) {
    return (
      <Input
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={optionsQuery.isLoading ? 'Loading options...' : 'Enter value'}
      />
    );
  }

  return (
    <Select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select {input.displayName || propName}...</option>
      {options.map((opt) => (
        <option key={opt.value} value={opt.value}>
          {opt.text}
        </option>
      ))}
    </Select>
  );
}

function WorkflowDefinitionPickerField({
  value,
  disabled,
  onChange,
}: {
  value: string;
  disabled?: boolean;
  onChange: (nextValue: string) => void;
}) {
  const scope = useWorkflowScope();
  const defsQuery = useQuery(
    scopedWorkflowQueryOptions(
      scope,
      workflowDefinitionsListQueryOptions({ pageNumber: 1, pageSize: 100, versionOptions: 'Latest' }),
    ),
  );
  const items = defsQuery.data?.items ?? [];

  return (
    <Select value={value} disabled={disabled} onChange={(e) => onChange(e.target.value)}>
      <option value="">Select workflow definition...</option>
      {items.map((def) => (
        <option key={def.definitionId ?? def.id} value={def.definitionId ?? ''}>
          {def.name || def.definitionId} (v{def.version ?? 1})
        </option>
      ))}
    </Select>
  );
}

function FlowSwitchCasesEditor({
  cases,
  disabled,
  onChange,
}: {
  cases: ElsaFlowSwitchCase[];
  disabled?: boolean;
  onChange: (next: ElsaFlowSwitchCase[]) => void;
}) {
  const addCase = () => {
    const idx = cases.length + 1;
    onChange([...cases, { label: `Case ${idx}`, condition: { type: 'Literal', value: '' } }]);
  };

  const updateCase = (index: number, patch: Partial<ElsaFlowSwitchCase>) => {
    onChange(cases.map((c, i) => (i === index ? { ...c, ...patch } : c)));
  };

  const removeCase = (index: number) => {
    onChange(cases.filter((_, i) => i !== index));
  };

  return (
    <div className="space-y-2 rounded-lg border border-border/80 bg-muted/25 p-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-foreground">Switch Cases (Outbound Ports)</span>
        {!disabled ? (
          <Button type="button" size="sm" variant="outline" onClick={addCase}>
            <Plus className="size-3" />
            Add Case
          </Button>
        ) : null}
      </div>
      {cases.length === 0 ? (
        <p className="text-[11px] text-muted-foreground">No cases yet — add a case to create an outbound port.</p>
      ) : (
        <div className="space-y-2">
          {cases.map((item, idx) => (
            <div key={idx} className="space-y-1.5 rounded-md border border-border/70 bg-card p-2">
              <div className="flex items-center gap-1.5">
                <Input
                  value={item.label}
                  disabled={disabled}
                  onChange={(e) => updateCase(idx, { label: e.target.value })}
                  placeholder="Port label"
                  className="h-7 text-xs"
                />
                {!disabled ? (
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    onClick={() => removeCase(idx)}
                  >
                    <Trash2 className="size-3.5 text-destructive" />
                  </Button>
                ) : null}
              </div>
              <Input
                value={String(item.condition?.value ?? '')}
                disabled={disabled}
                onChange={(e) =>
                  updateCase(idx, {
                    condition: { type: item.condition?.type || 'Literal', value: e.target.value },
                  })
                }
                placeholder="Condition expression"
                className="h-7 font-mono text-[11px]"
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function ForkBranchesEditor({
  branches,
  disabled,
  onChange,
}: {
  branches: string[];
  disabled?: boolean;
  onChange: (next: string[]) => void;
}) {
  const addBranch = () => {
    onChange([...branches, `Branch ${branches.length + 1}`]);
  };

  return (
    <div className="space-y-2 rounded-lg border border-border/80 bg-muted/25 p-2.5">
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-medium text-foreground">Fork Branches</span>
        {!disabled ? (
          <Button type="button" size="sm" variant="outline" onClick={addBranch}>
            <Plus className="size-3" />
            Add Branch
          </Button>
        ) : null}
      </div>
      <div className="space-y-1.5">
        {branches.map((branch, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            <Input
              value={branch}
              disabled={disabled}
              onChange={(e) =>
                onChange(branches.map((b, i) => (i === idx ? e.target.value : b)))
              }
              className="h-7 text-xs"
            />
            {!disabled ? (
              <Button
                type="button"
                size="icon-sm"
                variant="ghost"
                onClick={() => onChange(branches.filter((_, i) => i !== idx))}
              >
                <Trash2 className="size-3.5 text-destructive" />
              </Button>
            ) : null}
          </div>
        ))}
      </div>
    </div>
  );
}

function ActivityDescriptorOverview({
  descriptor,
  config,
}: {
  descriptor?: ActivityDescriptor;
  config?: WorkflowActivityConfig;
}) {
  const [showExample, setShowExample] = useState(false);

  if (!descriptor && !config) return null;

  const browsablePorts = (descriptor?.ports ?? []).filter((p) => p.isBrowsable !== false);
  const summaryText = config?.summary || descriptor?.description;

  if (!summaryText && !config?.notes?.length && !config?.example && browsablePorts.length === 0) {
    return null;
  }

  return (
    <div className="min-w-0 space-y-2 rounded-xl border border-primary/20 bg-primary/5 p-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Info className="size-3.5 shrink-0 text-primary" />
        <span className="text-xs font-semibold text-foreground">
          {descriptor?.displayName || descriptor?.name || 'Activity Details'}
        </span>
        {descriptor?.category ? (
          <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
            {descriptor.category}
          </Badge>
        ) : null}
        {config?.subGroup ? (
          <Badge variant="outline" className="border-primary/30 bg-primary/10 px-1.5 py-0 text-[9px] text-primary">
            {config.subGroup}
          </Badge>
        ) : null}
        {descriptor?.kind ? (
          <Badge variant="outline" className="px-1.5 py-0 text-[9px]">
            {descriptor.kind}
          </Badge>
        ) : null}
      </div>

      {summaryText ? (
        <p className="break-words text-[11px] leading-relaxed text-muted-foreground">
          {summaryText}
        </p>
      ) : null}

      {descriptor?.description && config?.summary && descriptor.description !== config.summary ? (
        <p className="break-words text-[10px] leading-snug text-muted-foreground/85">
          {descriptor.description}
        </p>
      ) : null}

      {config?.notes && config.notes.length > 0 ? (
        <ul className="space-y-1 border-t border-border/50 pt-2">
          {config.notes.map((note, idx) => (
            <li key={idx} className="flex items-start gap-1.5 text-[10px] leading-snug text-muted-foreground">
              <span className="mt-1 size-1 shrink-0 rounded-full bg-primary/70" />
              <span className="break-words">{note}</span>
            </li>
          ))}
        </ul>
      ) : null}

      {browsablePorts.length > 0 ? (
        <div className="space-y-1 border-t border-border/50 pt-2">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
            Outbound Ports
          </span>
          <div className="space-y-1">
            {browsablePorts.map((port) => {
              const portName = port.name ?? '';
              const portDesc = config?.ports?.[portName];
              return (
                <div key={portName} className="flex items-start gap-1.5 text-[10px]">
                  <Badge variant="outline" className="shrink-0 px-1.5 py-0 font-mono text-[9px]">
                    {port.displayName || portName}
                  </Badge>
                  <span className="break-words text-muted-foreground">
                    {portDesc || port.type || 'Flow'}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      ) : null}

      {config?.example ? (
        <div className="border-t border-border/50 pt-1.5">
          <button
            type="button"
            onClick={() => setShowExample((prev) => !prev)}
            className="flex w-full items-center gap-1.5 text-left text-[11px] font-medium text-primary hover:underline"
          >
            <Lightbulb className="size-3 shrink-0" />
            <span className="min-w-0 flex-1 truncate">Example: {config.example.title}</span>
            {showExample ? <ChevronDown className="size-3 shrink-0" /> : <ChevronRight className="size-3 shrink-0" />}
          </button>
          {showExample ? (
            <div className="mt-2 space-y-1.5 rounded-lg border border-border/70 bg-card/80 p-2 text-[10px]">
              <p className="break-words text-muted-foreground">{config.example.description}</p>
              {config.example.sampleInputs ? (
                <div className="space-y-0.5 rounded bg-muted/50 p-1.5 font-mono">
                  {Object.entries(config.example.sampleInputs).map(([k, v]) => (
                    <div key={k} className="flex items-start justify-between gap-2">
                      <span className="text-muted-foreground">{k}:</span>
                      <span className="break-all text-right text-foreground">{v}</span>
                    </div>
                  ))}
                </div>
              ) : null}
              {config.example.sampleOutput ? (
                <p className="break-words font-mono text-[10px] text-success">
                  → {config.example.sampleOutput}
                </p>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

function OutputFieldReference({
  outputConfig,
}: {
  outputConfig?: WorkflowActivityOutputConfig;
}) {
  const [expanded, setExpanded] = useState(false);

  if (!outputConfig?.fieldsSummary?.length && !outputConfig?.usageNote) return null;

  return (
    <div className="space-y-1">
      {outputConfig.usageNote ? (
        <p className="break-words text-[10px] leading-snug text-muted-foreground">
          {outputConfig.usageNote}
        </p>
      ) : null}
      {outputConfig.fieldsSummary && outputConfig.fieldsSummary.length > 0 ? (
        <div>
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center gap-1 text-[10px] font-medium text-primary hover:underline"
          >
            {expanded ? <ChevronDown className="size-2.5" /> : <ChevronRight className="size-2.5" />}
            DTO fields ({outputConfig.fieldsSummary.length})
          </button>
          {expanded ? (
            <div className="mt-1 flex flex-wrap gap-1 rounded-md border border-border/60 bg-muted/35 p-1.5">
              {outputConfig.fieldsSummary.map((field) => (
                <code
                  key={field}
                  className="rounded bg-card px-1 py-0.5 font-mono text-[9px] text-foreground"
                >
                  {field}
                </code>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

export function ActivityPropertyForm({
  activity,
  descriptor,
  workflowDefinitionId,
  variables,
  workflowInputs = [],
  workflowOutputs = [],
  expressionDescriptors,
  commitStrategies,
  logPersistenceStrategies,
  readOnly = false,
  embedded = false,
  hideLifecycleSwitches = false,
  onChange,
  onClone,
}: ActivityPropertyFormProps) {
  const { data: jsTypeDefinitions } = useElsaJsTypeDefinitions(
    workflowDefinitionId,
    variables,
  );

  const activityConfig = useMemo(
    () => getWorkflowActivityConfig(descriptor?.typeName || activity.type),
    [descriptor?.typeName, activity.type],
  );

  const sortedInputs = useMemo(() => {
    return [...(descriptor?.inputs ?? [])]
      .filter((i) => i.isBrowsable !== false && i.uiHint !== 'embedded-activity')
      .sort((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0));
  }, [descriptor]);

  const serializableSyntaxes = useMemo(
    () => mergeSerializableSyntaxes(expressionDescriptors),
    [expressionDescriptors],
  );

  const updateWrappedInput = (input: InputDescriptor, nextWrapped: ElsaWrappedInput) => {
    if (!input.name) return;
    onChange(setActivityProp(activity, input.name, nextWrapped));
  };

  const updateInputValue = (input: InputDescriptor, syntax: string, nextVal: unknown) => {
    if (!input.name) return;
    if (input.isWrapped === false) {
      onChange(setActivityProp(activity, input.name, nextVal));
      return;
    }
    const wrapped = readWrappedInput(activity, input);
    updateWrappedInput(input, {
      typeName: wrapped.typeName,
      expression: { type: syntax, value: nextVal },
    });
  };

  const updateOutputBinding = (output: OutputDescriptor, variableId: string) => {
    if (!output.name) return;
    if (!variableId) {
      onChange(setActivityProp(activity, output.name, null));
      return;
    }
    const bound: ElsaBoundOutput = {
      typeName: typeof output.typeName === 'string' ? output.typeName : 'Object',
      memoryReference: { id: variableId },
    };
    onChange(setActivityProp(activity, output.name, bound));
  };

  const content = (
    <div className={embedded ? 'min-w-0 space-y-3' : 'min-w-0 space-y-4 p-3'}>
        <ActivityDescriptorOverview descriptor={descriptor} config={activityConfig} />

        {/* Identity */}
        <div className="min-w-0 space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <span className="min-w-0 truncate text-xs font-semibold text-foreground">
              {embedded ? 'Activity Properties' : 'Node Identity'}
            </span>
            <div className="flex shrink-0 items-center gap-1.5">
              {!readOnly && onClone ? (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={onClone}
                  className="h-6 px-2 text-[10px]"
                >
                  <Copy className="size-3" />
                  Clone
                </Button>
              ) : null}
              <Badge variant="outline" className="font-mono text-[10px]">
                v{activity.version ?? descriptor?.version ?? 1}
              </Badge>
            </div>
          </div>
          <p className="break-all font-mono text-[10px] text-muted-foreground">{activity.type}</p>

          <div className="space-y-1.5">
            <Label className="text-[11px]">Activity Name (ID)</Label>
            <Input
              value={activity.name ?? ''}
              disabled={readOnly}
              onChange={(e) => onChange({ ...activity, name: e.target.value })}
              className="h-8 font-mono text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px]">Display Label</Label>
            <Input
              value={activity.metadata?.displayText ?? ''}
              disabled={readOnly}
              onChange={(e) =>
                onChange({
                  ...activity,
                  metadata: { ...activity.metadata, displayText: e.target.value },
                })
              }
              placeholder={descriptor?.displayName ?? descriptor?.name ?? ''}
              className="h-8 text-xs"
            />
          </div>

          {!hideLifecycleSwitches ? (
            <>
              <div className="flex min-w-0 items-center justify-between gap-2 pt-1">
                <span className="min-w-0 truncate text-[11px] text-muted-foreground">Can Start Workflow</span>
                <Switch
                  disabled={readOnly}
                  checked={Boolean(activity.customProperties?.canStartWorkflow)}
                  onCheckedChange={(checked) =>
                    onChange({
                      ...activity,
                      customProperties: { ...activity.customProperties, canStartWorkflow: checked },
                    })
                  }
                  className="shrink-0"
                />
              </div>

              <div className="flex min-w-0 items-center justify-between gap-2">
                <span className="min-w-0 truncate text-[11px] text-muted-foreground">Run Asynchronously</span>
                <Switch
                  disabled={readOnly}
                  checked={Boolean(activity.customProperties?.runAsynchronously)}
                  onCheckedChange={(checked) =>
                    onChange({
                      ...activity,
                      customProperties: { ...activity.customProperties, runAsynchronously: checked },
                    })
                  }
                  className="shrink-0"
                />
              </div>
            </>
          ) : null}
        </div>

        {/* Inputs */}
        {sortedInputs.length > 0 ? (
          <div className="space-y-3 rounded-xl border border-border/80 bg-background/60 p-3">
            <span className="text-xs font-semibold text-foreground">Inputs</span>

            {sortedInputs.map((input) => {
              const propName = input.name ?? '';
              if (input.uiHint === 'flow-switch-editor' || input.uiHint === 'switch-editor') {
                return (
                  <FlowSwitchCasesEditor
                    key={propName}
                    cases={readFlowSwitchCases(activity)}
                    disabled={readOnly || Boolean(input.isReadOnly)}
                    onChange={(nextCases) => onChange(setActivityProp(activity, propName, nextCases))}
                  />
                );
              }
              if (input.uiHint === 'dynamic-outcomes') {
                return (
                  <ForkBranchesEditor
                    key={propName}
                    branches={readForkBranches(activity)}
                    disabled={readOnly || Boolean(input.isReadOnly)}
                    onChange={(nextBranches) =>
                      onChange(setActivityProp(activity, propName, nextBranches))
                    }
                  />
                );
              }

              const rawProp = getActivityProp(activity, propName);
              const wrapped = readWrappedInput(activity, input);
              const syntax = wrapped.expression?.type || 'Literal';
              const rawVal = input.isWrapped === false ? (rawProp ?? input.defaultValue) : wrapped.expression?.value;
              const strVal =
                rawVal === null || rawVal === undefined
                  ? ''
                  : typeof rawVal === 'object'
                    ? JSON.stringify(rawVal, null, 2)
                    : String(rawVal);

              const selectedVarRef =
                syntax === 'Variable' || input.uiHint === 'variable-picker'
                  ? resolveVariableRef(rawVal, wrapped.memoryReference?.id, variables)
                  : null;
              const selectedInputName =
                syntax === 'Input' || input.uiHint === 'input-picker'
                  ? resolveInputExpressionName(rawVal)
                  : '';
              const hasOrphanVarOption = Boolean(
                selectedVarRef && !variables.some((v) => v.id === selectedVarRef.id),
              );

              const disabled = readOnly || Boolean(input.isReadOnly);
              const fieldConfig = activityConfig?.inputs?.[propName];
              const typeLabel = typeof input.typeName === 'string' ? input.typeName : '';
              const hasDefault =
                input.defaultValue !== undefined &&
                input.defaultValue !== null &&
                input.defaultValue !== '';

              return (
                <div key={propName} className="min-w-0 space-y-1.5 border-t border-border/50 pt-2.5 first:border-0 first:pt-0">
                  <div className="flex min-w-0 items-center justify-between gap-2">
                    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1">
                      <Label className="min-w-0 break-words text-[11px] font-medium text-foreground">
                        {fieldConfig?.label || input.displayName || propName}
                        {fieldConfig?.required ? (
                          <span className="ml-0.5 text-destructive" title="Required">
                            *
                          </span>
                        ) : null}
                      </Label>
                      {typeLabel ? (
                        <Badge variant="outline" className="px-1 py-0 font-mono text-[9px] text-muted-foreground">
                          {typeLabel}
                        </Badge>
                      ) : null}
                      {input.category ? (
                        <Badge variant="outline" className="px-1 py-0 text-[9px] text-muted-foreground">
                          {input.category}
                        </Badge>
                      ) : null}
                      {hasDefault ? (
                        <span className="rounded bg-muted px-1 py-0 font-mono text-[9px] text-muted-foreground">
                          default: {String(input.defaultValue)}
                        </span>
                      ) : null}
                    </div>
                    {input.isWrapped !== false ? (
                      <select
                        value={syntax}
                        disabled={disabled}
                        onChange={(e) => {
                          const nextSyntax = e.target.value;
                          const matchedInput = workflowInputs.find(
                            (wi) => wi.name === resolveInputExpressionName(rawVal),
                          );
                          const nextValue =
                            nextSyntax === 'Variable'
                              ? null
                              : nextSyntax === 'Input'
                                ? matchedInput
                                  ? buildInputExpressionValue(matchedInput)
                                  : null
                                : syntax === 'Variable' || syntax === 'Input'
                                  ? ''
                                  : rawVal;
                          updateWrappedInput(input, {
                            typeName: wrapped.typeName,
                            expression: {
                              type: nextSyntax,
                              value: nextValue,
                            },
                          });
                        }}
                        className="max-w-[120px] shrink-0 truncate rounded border border-border bg-card px-1.5 py-0.5 text-[10px] text-muted-foreground"
                      >
                        {serializableSyntaxes.map((s) => (
                          <option key={s.type} value={s.type}>
                            {s.displayName}
                          </option>
                        ))}
                      </select>
                    ) : null}
                  </div>

                  {syntax === 'Variable' || input.uiHint === 'variable-picker' ? (
                    <Select
                      value={selectedVarRef?.id ?? ''}
                      disabled={disabled}
                      onChange={(e) => {
                        const selectedVar = variables.find(
                          (v) => v.id === e.target.value || v.name === e.target.value,
                        );
                        const varPayload = selectedVar ? buildVariableExpressionValue(selectedVar) : null;
                        if (input.isWrapped === false) {
                          onChange(setActivityProp(activity, propName, varPayload));
                          return;
                        }
                        updateWrappedInput(input, {
                          typeName: wrapped.typeName,
                          expression: {
                            type: 'Variable',
                            value: varPayload,
                          },
                        });
                      }}
                    >
                      <option value="">Select workflow variable...</option>
                      {hasOrphanVarOption && selectedVarRef ? (
                        <option value={selectedVarRef.id}>
                          {selectedVarRef.name} (Embedded)
                        </option>
                      ) : null}
                      {variables.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.typeName})
                        </option>
                      ))}
                    </Select>
                  ) : syntax === 'Input' || input.uiHint === 'input-picker' ? (
                    <Select
                      value={selectedInputName}
                      disabled={disabled}
                      onChange={(e) => {
                        const picked = e.target.value;
                        const inputPayload = picked
                          ? buildInputExpressionValue(picked, workflowInputs)
                          : null;
                        updateInputValue(
                          input,
                          input.isWrapped !== false ? 'Input' : syntax,
                          inputPayload,
                        );
                      }}
                    >
                      <option value="">
                        {workflowInputs.length > 0
                          ? 'Select workflow input...'
                          : 'No workflow inputs declared (add in I/O tab)'}
                      </option>
                      {selectedInputName &&
                      !workflowInputs.some((wi) => wi.name === selectedInputName) ? (
                        <option value={selectedInputName}>{selectedInputName} (Custom)</option>
                      ) : null}
                      {workflowInputs.map((wi) => (
                        <option key={wi.name ?? ''} value={wi.name ?? ''}>
                          {wi.displayName || wi.name} ({wi.name}) · {resolveTypeLabel(wi.type)}
                        </option>
                      ))}
                    </Select>
                  ) : input.uiHint === 'output-picker' ||
                    (activity.type === 'Elsa.SetOutput' &&
                      propName.toLowerCase() === 'outputname' &&
                      syntax === 'Literal' &&
                      workflowOutputs.length > 0) ? (
                    <Select
                      value={strVal}
                      disabled={disabled}
                      onChange={(e) => updateInputValue(input, syntax, e.target.value)}
                    >
                      <option value="">
                        {workflowOutputs.length > 0
                          ? 'Select workflow output...'
                          : 'No workflow outputs declared (add in I/O tab)'}
                      </option>
                      {strVal && !workflowOutputs.some((wo) => wo.name === strVal) ? (
                        <option value={strVal}>{strVal} (Custom)</option>
                      ) : null}
                      {workflowOutputs.map((wo) => (
                        <option key={wo.name ?? ''} value={wo.name ?? ''}>
                          {wo.displayName || wo.name} ({wo.name}) · {resolveTypeLabel(wo.type)}
                        </option>
                      ))}
                    </Select>
                  ) : input.uiHint === 'checkbox' ? (
                    <div className="flex items-center justify-between rounded-lg border border-border/70 px-2.5 py-1.5">
                      <span className="text-[11px] text-muted-foreground">Enabled</span>
                      <Switch
                        disabled={disabled}
                        checked={rawVal === true || strVal.toLowerCase() === 'true'}
                        onCheckedChange={(checked) => updateInputValue(input, syntax, checked)}
                      />
                    </div>
                  ) : input.uiHint === 'dropdown' ? (
                    <DynamicDropdownField
                      activityTypeName={activity.type}
                      input={input}
                      value={strVal}
                      disabled={disabled}
                      onChange={(nextVal) => updateInputValue(input, syntax, nextVal)}
                    />
                  ) : input.uiHint === 'workflow-definition-picker' ? (
                    <WorkflowDefinitionPickerField
                      value={strVal}
                      disabled={disabled}
                      onChange={(nextVal) => updateInputValue(input, syntax, nextVal)}
                    />
                  ) : syntax.toLowerCase() === 'javascript' ? (
                    <CodeEditorField
                      value={strVal}
                      onChange={(nextVal) => updateInputValue(input, syntax, nextVal)}
                      language="javascript"
                      label={input.displayName || propName}
                      modalTitle={`${input.displayName || propName} — JavaScript`}
                      modalDescription={input.description || undefined}
                      placeholder={
                        input.description ||
                        `// Enter JavaScript for ${input.displayName || propName}`
                      }
                      helperHint={ELSA_JS_HELPER_HINT}
                      typeDefinitions={jsTypeDefinitions}
                      readOnly={disabled}
                    />
                  ) : syntax === 'Json' || syntax === 'Object' || input.uiHint === 'json-editor' ? (
                    <CodeEditorField
                      value={strVal}
                      onChange={(nextVal) => updateInputValue(input, syntax, nextVal)}
                      language="json"
                      label={input.displayName || propName}
                      modalTitle={`${input.displayName || propName} — ${syntax}`}
                      modalDescription={input.description || undefined}
                      placeholder={
                        input.description ||
                        `{\n  // Enter ${syntax} for ${input.displayName || propName}\n}`
                      }
                      readOnly={disabled}
                    />
                  ) : syntax === 'Literal' && fieldConfig?.renderLiteralControl ? (
                    fieldConfig.renderLiteralControl({
                      value: strVal,
                      disabled,
                      placeholder: input.description || `Enter ${input.displayName || propName}`,
                      onChange: (nextVal) => updateInputValue(input, syntax, nextVal),
                    })
                  ) : (
                    <Input
                      type={input.isSensitive ? 'password' : 'text'}
                      inputMode={
                        typeLabel === 'Int32' || typeLabel === 'Int64'
                          ? 'numeric'
                          : typeLabel === 'Decimal' || typeLabel === 'Double' || typeLabel === 'Single'
                            ? 'decimal'
                            : undefined
                      }
                      value={strVal}
                      disabled={disabled}
                      onChange={(e) => updateInputValue(input, syntax, e.target.value)}
                      placeholder={input.description || `Enter ${input.displayName || propName}`}
                      className="h-8 text-xs"
                    />
                  )}

                  {input.description ? (
                    <p className="break-words text-[10px] leading-snug text-muted-foreground">
                      {input.description}
                    </p>
                  ) : null}
                  {fieldConfig?.hint ? (
                    <p className="break-words text-[10px] leading-snug text-primary/85">
                      {fieldConfig.hint}
                    </p>
                  ) : null}
                  {fieldConfig?.examples && fieldConfig.examples.length > 0 ? (
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="text-[9px] text-muted-foreground">e.g.</span>
                      {fieldConfig.examples.map((ex) => (
                        <code
                          key={ex}
                          className="rounded bg-muted px-1 py-0 font-mono text-[9px] text-foreground"
                        >
                          {ex}
                        </code>
                      ))}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </div>
        ) : null}

        {/* Outputs */}
        {(descriptor?.outputs?.length ?? 0) > 0 ? (
          <div className="min-w-0 space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
            <span className="text-xs font-semibold text-foreground">Outputs -&gt; Variables</span>
            {(descriptor?.outputs ?? [])
              .filter((o) => o.isBrowsable !== false)
              .map((output) => {
                const propName = output.name ?? '';
                const bound = readBoundOutput(activity, output);
                const outputConfig = activityConfig?.outputs?.[propName];
                const outputTypeLabel = typeof output.typeName === 'string' ? output.typeName : '';
                return (
                  <div key={propName} className="min-w-0 space-y-1.5 border-t border-border/50 pt-2 first:border-0 first:pt-0">
                    <div className="flex min-w-0 flex-wrap items-center gap-1">
                      <Label className="block break-words text-[11px] font-medium text-foreground">
                        {output.displayName || propName}
                      </Label>
                      {outputTypeLabel ? (
                        <Badge variant="outline" className="px-1 py-0 font-mono text-[9px] text-muted-foreground">
                          {outputTypeLabel}
                        </Badge>
                      ) : null}
                    </div>
                    <Select
                      value={bound?.memoryReference?.id ?? ''}
                      disabled={readOnly}
                      onChange={(e) => updateOutputBinding(output, e.target.value)}
                    >
                      <option value="">Not bound to variable</option>
                      {variables.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.typeName})
                        </option>
                      ))}
                    </Select>
                    {output.description ? (
                      <p className="break-words text-[10px] leading-snug text-muted-foreground">
                        {output.description}
                      </p>
                    ) : null}
                    <OutputFieldReference outputConfig={outputConfig} />
                  </div>
                );
              })}
          </div>
        ) : null}

        {/* Runtime Resilience Policies */}
        {(commitStrategies.length > 0 || logPersistenceStrategies.length > 0) ? (
          <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
            <span className="text-xs font-semibold text-foreground">Execution Policies</span>
            {commitStrategies.length > 0 ? (
              <div className="space-y-1">
                <Label className="text-[11px]">Commit Strategy</Label>
                <Select
                  disabled={readOnly}
                  value={activity.customProperties?.commitStrategyName ?? ''}
                  onChange={(e) =>
                    onChange({
                      ...activity,
                      customProperties: {
                        ...activity.customProperties,
                        commitStrategyName: e.target.value || undefined,
                      },
                    })
                  }
                >
                  <option value="">Inherit workflow default</option>
                  {commitStrategies.map((s) => (
                    <option key={s.name} value={s.name}>
                      {s.displayName}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}

            {logPersistenceStrategies.length > 0 ? (
              <div className="space-y-1">
                <Label className="text-[11px]">Log Persistence</Label>
                <Select
                  disabled={readOnly}
                  value={
                    typeof activity.customProperties?.logPersistenceMode === 'string'
                      ? activity.customProperties.logPersistenceMode
                      : ''
                  }
                  onChange={(e) =>
                    onChange({
                      ...activity,
                      customProperties: {
                        ...activity.customProperties,
                        logPersistenceMode: e.target.value || undefined,
                      },
                    })
                  }
                >
                  <option value="">Default</option>
                  {logPersistenceStrategies.map((s) => (
                    <option key={s.typeName} value={s.typeName}>
                      {s.displayName}
                    </option>
                  ))}
                </Select>
              </div>
            ) : null}
          </div>
        ) : null}
    </div>
  );

  if (embedded) return content;

  return (
    <ScrollArea
      className="min-h-0 flex-1"
      viewportClassName="[&>div]:!block [&>div]:min-w-0 [&>div]:w-full"
    >
      {content}
    </ScrollArea>
  );
}
