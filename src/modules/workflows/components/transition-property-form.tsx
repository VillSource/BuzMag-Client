import { useMemo } from 'react';
import { ArrowDown, ArrowRight, ArrowUp, RefreshCw, Trash2, Zap } from 'lucide-react';
import { CodeEditorField } from '@/core/components/code-editor';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Select } from '@/core/components/ui/select';
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';
import { cn } from '@/core/utils/cn';
import { EmbeddedActivitySlotEditor } from '@/modules/workflows/components/embedded-activity-slot-editor';
import {
  ELSA_JS_HELPER_HINT,
  useElsaJsTypeDefinitions,
} from '@/modules/workflows/hooks/use-elsa-js-types';
import type {
  ActivityDescriptor,
  CommitStrategyDescriptor,
  ElsaFlowchartActivity,
  ElsaStateMachineState,
  ElsaStateMachineTransition,
  ExpressionDescriptorModel,
  InputDefinition,
  LogPersistenceStrategyDescriptor,
  OutputDefinition,
  VariableDefinition,
} from '@/modules/workflows/types/elsa.types';
import {
  buildInputExpressionValue,
  buildVariableExpressionValue,
  createActivityFromDescriptor,
  createClientId,
  resolveInputExpressionName,
  resolveVariableRef,
} from '@/modules/workflows/utils/flowchart-mapper';
import {
  mergeSerializableSyntaxes,
  resolveTypeLabel,
} from '@/modules/workflows/utils/workflow-io-helpers';

interface TransitionPropertyFormProps {
  transition: ElsaStateMachineTransition;
  rootNodeId: string;
  allStates: ElsaStateMachineState[];
  siblingIndex: number;
  siblingCount: number;
  descriptors: ActivityDescriptor[];
  descriptorsMap: Map<string, ActivityDescriptor>;
  workflowDefinitionId?: string;
  variables: VariableDefinition[];
  workflowInputs?: InputDefinition[];
  workflowOutputs?: OutputDefinition[];
  expressionDescriptors: ExpressionDescriptorModel[];
  commitStrategies: CommitStrategyDescriptor[];
  logPersistenceStrategies: LogPersistenceStrategyDescriptor[];
  readOnly?: boolean;
  onUpdateTransition: (nextTransition: ElsaStateMachineTransition) => void;
  onReorderTransition: (transitionId: string, direction: 'up' | 'down') => void;
  onDeleteTransition: (transitionId: string) => void;
  onSelectState: (stateId: string) => void;
}

export function TransitionPropertyForm({
  transition,
  rootNodeId,
  allStates,
  siblingIndex,
  siblingCount,
  descriptors,
  descriptorsMap,
  workflowDefinitionId,
  variables,
  workflowInputs = [],
  workflowOutputs = [],
  expressionDescriptors,
  commitStrategies,
  logPersistenceStrategies,
  readOnly = false,
  onUpdateTransition,
  onReorderTransition,
  onDeleteTransition,
  onSelectState,
}: TransitionPropertyFormProps) {
  const { data: jsTypeDefinitions } = useElsaJsTypeDefinitions(
    workflowDefinitionId,
    variables,
  );
  const isTriggered = Boolean(transition.trigger);
  const hasCondition = Boolean(transition.condition);

  const serializableSyntaxes = useMemo(
    () => mergeSerializableSyntaxes(expressionDescriptors),
    [expressionDescriptors],
  );

  const fromStateObj = allStates.find((s) => s.name === transition.from);
  const toStateObj = allStates.find((s) => s.name === transition.to);

  const createDefaultTrigger = (): ElsaFlowchartActivity => {
    const eventDesc = descriptorsMap.get('Elsa.Event');
    const parentId = `${rootNodeId}:${transition.id}`;
    if (eventDesc) {
      return createActivityFromDescriptor(eventDesc, parentId, { x: 0, y: 0 }, []);
    }
    const trigId = createClientId('act');
    return {
      id: trigId,
      nodeId: `${parentId}:${trigId}`,
      name: 'Event1',
      type: 'Elsa.Event',
      version: 1,
      customProperties: { canStartWorkflow: false, runAsynchronously: false },
      metadata: { displayText: 'Event' },
      eventName: {
        typeName: 'String',
        expression: {
          type: 'Literal',
          value: `On${transition.to.replace(/[^a-zA-Z0-9_]/g, '') || 'Event'}`,
        },
      },
    };
  };

  return (
    <ScrollArea
      className="min-h-0 flex-1"
      viewportClassName="[&>div]:!block [&>div]:min-w-0 [&>div]:w-full"
    >
      <div className="min-w-0 space-y-4 p-3">
        {/* Identity & State Routing */}
        <div className="min-w-0 space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">Transition Routing</span>
            <div className="flex items-center gap-1">
              <Badge variant="outline" className="font-mono text-[10px] tabular">
                #{siblingIndex + 1} / {Math.max(1, siblingCount)}
              </Badge>
              {!readOnly ? (
                <>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    title="Move priority earlier"
                    disabled={siblingIndex <= 0}
                    onClick={() => onReorderTransition(transition.id, 'up')}
                    className="size-6"
                  >
                    <ArrowUp className="size-3" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    title="Move priority later"
                    disabled={siblingIndex >= siblingCount - 1}
                    onClick={() => onReorderTransition(transition.id, 'down')}
                    className="size-6"
                  >
                    <ArrowDown className="size-3" />
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    title="Delete transition"
                    aria-label="Delete transition"
                    onClick={() => onDeleteTransition(transition.id)}
                    className="size-6 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3" />
                  </Button>
                </>
              ) : null}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5 rounded-lg bg-muted/40 px-2.5 py-1.5 text-[11px]">
            {fromStateObj ? (
              <button
                type="button"
                onClick={() => onSelectState(fromStateObj.id)}
                className="font-mono font-semibold text-foreground hover:text-primary"
              >
                {transition.from}
              </button>
            ) : (
              <span className="font-mono">{transition.from}</span>
            )}
            <ArrowRight className="size-3 text-muted-foreground" />
            {toStateObj ? (
              <button
                type="button"
                onClick={() => onSelectState(toStateObj.id)}
                className="font-mono font-semibold text-primary hover:underline"
              >
                {transition.to}
              </button>
            ) : (
              <span className="font-mono text-primary">{transition.to}</span>
            )}
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px]">Transition Label</Label>
            <Input
              value={transition.displayName ?? ''}
              disabled={readOnly}
              onChange={(e) =>
                onUpdateTransition({
                  ...transition,
                  displayName: e.target.value,
                })
              }
              placeholder="e.g. On Payment Received"
              className="h-8 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px]">Transition Name (ID)</Label>
            <Input
              value={transition.name ?? ''}
              disabled={readOnly}
              onChange={(e) =>
                onUpdateTransition({
                  ...transition,
                  name: e.target.value,
                })
              }
              className="h-8 font-mono text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <Label className="text-[11px]">From State</Label>
              <Select
                disabled={readOnly}
                value={transition.from}
                onChange={(e) =>
                  onUpdateTransition({
                    ...transition,
                    from: e.target.value,
                    sourceState: e.target.value,
                  })
                }
              >
                {allStates.map((st) => (
                  <option key={st.id} value={st.name}>
                    {st.name}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <Label className="text-[11px]">To State</Label>
              <Select
                disabled={readOnly}
                value={transition.to}
                onChange={(e) =>
                  onUpdateTransition({
                    ...transition,
                    to: e.target.value,
                    targetState: e.target.value,
                  })
                }
              >
                {allStates.map((st) => (
                  <option key={st.id} value={st.name}>
                    {st.name}
                  </option>
                ))}
              </Select>
            </div>
          </div>
        </div>

        {/* Trigger Mode & Configuration */}
        <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
          <p className="text-xs font-semibold text-foreground">Trigger Mode</p>
          <div className="grid grid-cols-2 gap-1.5">
            <button
              type="button"
              disabled={readOnly}
              onClick={() => onUpdateTransition({ ...transition, trigger: null })}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors',
                !isTriggered
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              <RefreshCw className="size-3.5" />
              Automatic
            </button>
            <button
              type="button"
              disabled={readOnly}
              onClick={() => {
                if (!transition.trigger) {
                  onUpdateTransition({ ...transition, trigger: createDefaultTrigger() });
                }
              }}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded-lg border px-2.5 py-2 text-[11px] font-medium transition-colors',
                isTriggered
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:text-foreground',
              )}
            >
              <Zap className="size-3.5" />
              Triggered
            </button>
          </div>
          <p className="text-[10px] leading-snug text-muted-foreground">
            {isTriggered
              ? 'Transition arms its trigger activity when entering the source state. First winning trigger cancels competing outbound triggers.'
              : 'Triggerless transitions evaluate automatically in declaration order right after source state Entry completes.'}
          </p>
        </div>

        {isTriggered ? (
          <EmbeddedActivitySlotEditor
            title="Trigger Activity"
            description="Event, timer, or signal activity that initiates evaluation of this transition."
            emptyLabel="Switch to Automatic (no trigger)"
            activity={transition.trigger}
            parentNodeId={`${rootNodeId}:${transition.id}`}
            descriptors={descriptors}
            descriptorsMap={descriptorsMap}
            preferKind="Trigger"
            workflowDefinitionId={workflowDefinitionId}
            variables={variables}
            workflowInputs={workflowInputs}
            workflowOutputs={workflowOutputs}
            expressionDescriptors={expressionDescriptors}
            commitStrategies={commitStrategies}
            logPersistenceStrategies={logPersistenceStrategies}
            readOnly={readOnly}
            onChange={(nextTrigger) =>
              onUpdateTransition({ ...transition, trigger: nextTrigger })
            }
          />
        ) : null}

        {/* Guard Condition */}
        <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-foreground">Guard Condition</p>
              <p className="text-[10px] text-muted-foreground">
                Must evaluate to true for transition to proceed
              </p>
            </div>
            <Switch
              disabled={readOnly}
              checked={hasCondition}
              onCheckedChange={(checked) =>
                onUpdateTransition({
                  ...transition,
                  condition: checked ? { type: 'JavaScript', value: 'true' } : null,
                })
              }
            />
          </div>

          {hasCondition && transition.condition ? (
            <div className="space-y-2 pt-1">
              <div className="space-y-1">
                <Label className="text-[11px]">Expression Syntax</Label>
                <Select
                  disabled={readOnly}
                  value={transition.condition.type || 'Literal'}
                  onChange={(e) => {
                    const nextSyntax = e.target.value;
                    const prevSyntax = transition.condition?.type;
                    const curVal = transition.condition?.value;
                    const curInputName = resolveInputExpressionName(curVal);
                    const matchedInput = workflowInputs.find((wi) => wi.name === curInputName);
                    const resolvedVar = resolveVariableRef(curVal, undefined, variables);
                    const nextValue =
                      nextSyntax === 'Input'
                        ? matchedInput
                          ? buildInputExpressionValue(matchedInput)
                          : null
                        : nextSyntax === 'Variable'
                          ? resolvedVar?.variable
                            ? buildVariableExpressionValue(resolvedVar.variable)
                            : null
                          : prevSyntax === 'Input' || prevSyntax === 'Variable'
                            ? ''
                            : (curVal ?? '');
                    onUpdateTransition({
                      ...transition,
                      condition: {
                        type: nextSyntax,
                        value: nextValue,
                      },
                    });
                  }}
                >
                  {serializableSyntaxes.map((s) => (
                    <option key={s.type} value={s.type}>
                      {s.displayName}
                    </option>
                  ))}
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-[11px]">Condition Expression</Label>
                {transition.condition.type === 'Input' ? (
                  (() => {
                    const selectedInputName = resolveInputExpressionName(transition.condition.value);
                    return (
                      <Select
                        disabled={readOnly}
                        value={selectedInputName}
                        onChange={(e) => {
                          const picked = e.target.value;
                          onUpdateTransition({
                            ...transition,
                            condition: {
                              type: 'Input',
                              value: picked ? buildInputExpressionValue(picked, workflowInputs) : null,
                            },
                          });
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
                    );
                  })()
                ) : transition.condition.type === 'Variable' ? (
                  (() => {
                    const selectedVarRef = resolveVariableRef(
                      transition.condition.value,
                      undefined,
                      variables,
                    );
                    const hasOrphanVar = Boolean(
                      selectedVarRef && !variables.some((v) => v.id === selectedVarRef.id),
                    );
                    return (
                      <Select
                        disabled={readOnly}
                        value={selectedVarRef?.id ?? ''}
                        onChange={(e) => {
                          const selectedVar = variables.find(
                            (v) => v.id === e.target.value || v.name === e.target.value,
                          );
                          onUpdateTransition({
                            ...transition,
                            condition: {
                              type: 'Variable',
                              value: selectedVar ? buildVariableExpressionValue(selectedVar) : null,
                            },
                          });
                        }}
                      >
                        <option value="">Select workflow variable...</option>
                        {hasOrphanVar && selectedVarRef ? (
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
                    );
                  })()
                ) : transition.condition.type?.toLowerCase() === 'javascript' ? (
                  <CodeEditorField
                    value={
                      transition.condition.value === null || transition.condition.value === undefined
                        ? ''
                        : typeof transition.condition.value === 'object'
                          ? JSON.stringify(transition.condition.value)
                          : String(transition.condition.value)
                    }
                    onChange={(nextVal) =>
                      onUpdateTransition({
                        ...transition,
                        condition: {
                          type: transition.condition?.type || 'JavaScript',
                          value: nextVal,
                        },
                      })
                    }
                    language="javascript"
                    label="Guard Condition"
                    modalTitle="Transition Guard Condition — JavaScript"
                    placeholder="e.g. getVariable('Approved') === true"
                    helperHint={ELSA_JS_HELPER_HINT}
                    typeDefinitions={jsTypeDefinitions}
                    readOnly={readOnly}
                  />
                ) : transition.condition.type?.toLowerCase() === 'json' ||
                  transition.condition.type?.toLowerCase() === 'object' ? (
                  <CodeEditorField
                    value={
                      transition.condition.value === null || transition.condition.value === undefined
                        ? ''
                        : typeof transition.condition.value === 'object'
                          ? JSON.stringify(transition.condition.value, null, 2)
                          : String(transition.condition.value)
                    }
                    onChange={(nextVal) =>
                      onUpdateTransition({
                        ...transition,
                        condition: {
                          type: transition.condition?.type || 'Json',
                          value: nextVal,
                        },
                      })
                    }
                    language="json"
                    label="Guard Condition"
                    modalTitle={`Transition Guard Condition — ${transition.condition.type}`}
                    placeholder="{ }"
                    readOnly={readOnly}
                  />
                ) : (
                  <Textarea
                    rows={2}
                    disabled={readOnly}
                    value={
                      transition.condition.value === null || transition.condition.value === undefined
                        ? ''
                        : typeof transition.condition.value === 'object'
                          ? JSON.stringify(transition.condition.value)
                          : String(transition.condition.value)
                    }
                    onChange={(e) =>
                      onUpdateTransition({
                        ...transition,
                        condition: {
                          type: transition.condition?.type || 'Literal',
                          value: e.target.value,
                        },
                      })
                    }
                    placeholder="e.g. getVariable('Approved') === true"
                    className="font-mono text-[11px]"
                  />
                )}
              </div>
            </div>
          ) : null}
        </div>

        {/* Transition Action */}
        <EmbeddedActivitySlotEditor
          title="Transition Action"
          description="Optional activity executed after source Exit and before target Entry."
          emptyLabel="No transition action"
          activity={transition.action}
          parentNodeId={`${rootNodeId}:${transition.id}`}
          descriptors={descriptors}
          descriptorsMap={descriptorsMap}
          workflowDefinitionId={workflowDefinitionId}
          variables={variables}
          workflowInputs={workflowInputs}
          workflowOutputs={workflowOutputs}
          expressionDescriptors={expressionDescriptors}
          commitStrategies={commitStrategies}
          logPersistenceStrategies={logPersistenceStrategies}
          readOnly={readOnly}
          onChange={(nextAction) =>
            onUpdateTransition({ ...transition, action: nextAction })
          }
        />
      </div>
    </ScrollArea>
  );
}
