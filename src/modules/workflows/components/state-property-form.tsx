import { useEffect, useState } from 'react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  CircleDot,
  Copy,
  Flag,
  Play,
  Plus,
  RefreshCw,
  Trash2,
  Zap,
} from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Select } from '@/core/components/ui/select';
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';
import { EmbeddedActivitySlotEditor } from '@/modules/workflows/components/embedded-activity-slot-editor';
import type {
  ActivityDescriptor,
  CommitStrategyDescriptor,
  ElsaStateMachineState,
  ElsaStateMachineTransition,
  ExpressionDescriptorModel,
  InputDefinition,
  LogPersistenceStrategyDescriptor,
  OutputDefinition,
  VariableDefinition,
} from '@/modules/workflows/types/elsa.types';

interface StatePropertyFormProps {
  state: ElsaStateMachineState;
  isInitial: boolean;
  allStates: ElsaStateMachineState[];
  outboundTransitions: ElsaStateMachineTransition[];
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
  onRenameState: (stateId: string, nextName: string) => void;
  onUpdateState: (nextState: ElsaStateMachineState) => void;
  onSetInitial: (stateId: string) => void;
  onCloneState: (stateId: string) => void;
  onDeleteState: (stateId: string) => void;
  onAddTransition: (fromStateName: string, toStateName: string) => void;
  onSelectTransition: (transitionId: string) => void;
  onReorderTransition: (transitionId: string, direction: 'up' | 'down') => void;
  onDeleteTransition: (transitionId: string) => void;
}

export function StatePropertyForm({
  state,
  isInitial,
  allStates,
  outboundTransitions,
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
  onRenameState,
  onUpdateState,
  onSetInitial,
  onCloneState,
  onDeleteState,
  onAddTransition,
  onSelectTransition,
  onReorderTransition,
  onDeleteTransition,
}: StatePropertyFormProps) {
  const [draftName, setDraftName] = useState(state.name);
  const [nameError, setNameError] = useState<string | null>(null);
  const [newTargetState, setNewTargetState] = useState<string>('');

  useEffect(() => {
    setDraftName(state.name);
    setNameError(null);
  }, [state.id, state.name]);

  useEffect(() => {
    const defaultTarget =
      allStates.find((s) => s.id !== state.id)?.name ?? allStates[0]?.name ?? '';
    setNewTargetState((prev) =>
      prev && allStates.some((s) => s.name === prev) ? prev : defaultTarget,
    );
  }, [allStates, state.id]);

  const handleNameChange = (value: string) => {
    setDraftName(value);
    const trimmed = value.trim();
    if (!trimmed) {
      setNameError('State name is required.');
      return;
    }
    const duplicate = allStates.some((s) => s.id !== state.id && s.name === trimmed);
    if (duplicate) {
      setNameError(`State "${trimmed}" already exists.`);
      return;
    }
    setNameError(null);
    if (trimmed !== state.name) {
      onRenameState(state.id, trimmed);
    }
  };

  return (
    <ScrollArea
      className="min-h-0 flex-1"
      viewportClassName="[&>div]:!block [&>div]:min-w-0 [&>div]:w-full"
    >
      <div className="min-w-0 space-y-4 p-3">
        {/* Identity */}
        <div className="min-w-0 space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span className="text-xs font-semibold text-foreground">State Identity</span>
              {isInitial ? (
                <Badge variant="success" className="px-1.5 py-0 text-[9px]">
                  <Play className="size-2.5" />
                  Initial
                </Badge>
              ) : null}
              {state.isFinal ? (
                <Badge variant="warning" className="px-1.5 py-0 text-[9px]">
                  <Flag className="size-2.5" />
                  Final
                </Badge>
              ) : !isInitial ? (
                <Badge variant="default" className="px-1.5 py-0 text-[9px]">
                  <CircleDot className="size-2.5" />
                  Normal
                </Badge>
              ) : null}
            </div>
            <div className="flex items-center gap-1">
              {!readOnly ? (
                <>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    onClick={() => onCloneState(state.id)}
                    className="h-6 px-2 text-[10px]"
                  >
                    <Copy className="size-3" />
                    Clone
                  </Button>
                  <Button
                    type="button"
                    size="icon-sm"
                    variant="ghost"
                    title="Delete state"
                    aria-label="Delete state"
                    onClick={() => onDeleteState(state.id)}
                    className="size-6 text-muted-foreground hover:text-destructive"
                  >
                    <Trash2 className="size-3" />
                  </Button>
                </>
              ) : null}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px]">
              State Name (Identifier) <span className="text-destructive">*</span>
            </Label>
            <Input
              value={draftName}
              disabled={readOnly}
              onChange={(e) => handleNameChange(e.target.value)}
              className="h-8 font-mono text-xs"
            />
            {nameError ? <p className="text-[10px] font-medium text-destructive">{nameError}</p> : null}
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px]">Display Title</Label>
            <Input
              value={state.metadata?.displayText ?? ''}
              disabled={readOnly}
              onChange={(e) =>
                onUpdateState({
                  ...state,
                  metadata: { ...state.metadata, displayText: e.target.value },
                })
              }
              placeholder={state.name}
              className="h-8 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px]">Description</Label>
            <Textarea
              rows={2}
              value={state.metadata?.description ?? ''}
              disabled={readOnly}
              onChange={(e) =>
                onUpdateState({
                  ...state,
                  metadata: { ...state.metadata, description: e.target.value },
                })
              }
              placeholder="Optional state notes..."
              className="text-xs"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="text-[11px] font-medium text-foreground">Initial State</p>
              <p className="text-[10px] text-muted-foreground">Entry state when machine starts</p>
            </div>
            <Switch
              disabled={readOnly || isInitial}
              checked={isInitial}
              onCheckedChange={(checked) => {
                if (checked) onSetInitial(state.id);
              }}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-foreground">Final / Terminal State</p>
              <p className="text-[10px] text-muted-foreground">Marks completion of the machine</p>
            </div>
            <Switch
              disabled={readOnly}
              checked={Boolean(state.isFinal)}
              onCheckedChange={(checked) =>
                onUpdateState({
                  ...state,
                  isFinal: checked,
                })
              }
            />
          </div>
        </div>

        {/* Outbound Transitions */}
        <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-foreground">
              Outbound Transitions ({outboundTransitions.length})
            </span>
            {isInitial ? (
              <Badge variant="success" className="px-1.5 py-0 text-[9px]">
                <Play className="size-2.5" />
                Initial
              </Badge>
            ) : null}
          </div>

          {outboundTransitions.length === 0 ? (
            <p className="text-[11px] text-muted-foreground">
              No outbound transitions. Drag from this state&apos;s right handle or add one below.
            </p>
          ) : (
            <div className="space-y-1.5">
              {outboundTransitions.map((tr, idx) => (
                <div
                  key={tr.id}
                  className="flex items-center justify-between gap-1.5 rounded-lg border border-border/70 bg-card px-2 py-1.5"
                >
                  <button
                    type="button"
                    onClick={() => onSelectTransition(tr.id)}
                    className="flex min-w-0 flex-1 items-center gap-1.5 text-left hover:text-primary"
                  >
                    <Badge variant="outline" className="shrink-0 px-1 py-0 font-mono text-[9px] tabular">
                      #{idx + 1}
                    </Badge>
                    {tr.trigger ? (
                      <Zap className="size-3 shrink-0 text-warning" />
                    ) : (
                      <RefreshCw className="size-3 shrink-0 text-info" />
                    )}
                    <span className="truncate text-[11px] font-medium text-foreground">
                      {tr.displayName || tr.name || (tr.trigger ? 'Trigger' : 'Auto')}
                    </span>
                    <ArrowRight className="size-3 shrink-0 text-muted-foreground" />
                    <span className="truncate font-mono text-[10px] text-primary">{tr.to}</span>
                  </button>

                  {!readOnly ? (
                    <div className="flex shrink-0 items-center gap-0.5">
                      <button
                        type="button"
                        title="Move priority up"
                        disabled={idx === 0}
                        onClick={() => onReorderTransition(tr.id, 'up')}
                        className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowUp className="size-3" />
                      </button>
                      <button
                        type="button"
                        title="Move priority down"
                        disabled={idx >= outboundTransitions.length - 1}
                        onClick={() => onReorderTransition(tr.id, 'down')}
                        className="rounded p-0.5 text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-30"
                      >
                        <ArrowDown className="size-3" />
                      </button>
                      <button
                        type="button"
                        title="Delete transition"
                        onClick={() => onDeleteTransition(tr.id)}
                        className="rounded p-0.5 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                      >
                        <Trash2 className="size-3" />
                      </button>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}

          {!readOnly && allStates.length > 0 ? (
            <div className="flex items-center gap-1.5 pt-1">
              <Select
                value={newTargetState}
                onChange={(e) => setNewTargetState(e.target.value)}
                className="h-8 text-xs"
              >
                {allStates.map((st) => (
                  <option key={st.id} value={st.name}>
                    To: {st.metadata?.displayText || st.name} ({st.name})
                  </option>
                ))}
              </Select>
              <Button
                type="button"
                size="sm"
                variant="outline"
                disabled={!newTargetState}
                onClick={() => {
                  if (newTargetState) onAddTransition(state.name, newTargetState);
                }}
              >
                <Plus className="size-3.5" />
                Add
              </Button>
            </div>
          ) : null}
        </div>

        {/* Entry Activity */}
        <EmbeddedActivitySlotEditor
          title="Entry Activity"
          description="Executed automatically whenever the state machine enters this state."
          emptyLabel="No entry activity"
          activity={state.entry}
          parentNodeId={state.nodeId}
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
          onChange={(nextEntry) => onUpdateState({ ...state, entry: nextEntry })}
        />

        {/* Exit Activity */}
        <EmbeddedActivitySlotEditor
          title="Exit Activity"
          description="Executed before leaving this state and running the winning transition action."
          emptyLabel="No exit activity"
          activity={state.exit}
          parentNodeId={state.nodeId}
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
          onChange={(nextExit) => onUpdateState({ ...state, exit: nextExit })}
        />
      </div>
    </ScrollArea>
  );
}
