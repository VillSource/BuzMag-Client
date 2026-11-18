import { useMemo } from 'react';
import { Trash2 } from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { Select } from '@/core/components/ui/select';
import { ActivityPropertyForm } from '@/modules/workflows/components/activity-property-form';
import type {
  ActivityDescriptor,
  CommitStrategyDescriptor,
  ElsaFlowchartActivity,
  ExpressionDescriptorModel,
  InputDefinition,
  LogPersistenceStrategyDescriptor,
  OutputDefinition,
  VariableDefinition,
} from '@/modules/workflows/types/elsa.types';
import {
  createActivityFromDescriptor,
  createClientId,
  getActivityProp,
  isWrappedInputValue,
  setActivityProp,
} from '@/modules/workflows/utils/flowchart-mapper';

interface EmbeddedActivitySlotEditorProps {
  title: string;
  description?: string;
  emptyLabel: string;
  activity: ElsaFlowchartActivity | null | undefined;
  parentNodeId: string;
  descriptors: ActivityDescriptor[];
  descriptorsMap: Map<string, ActivityDescriptor>;
  preferKind?: 'Trigger' | 'Action';
  workflowDefinitionId?: string;
  variables: VariableDefinition[];
  workflowInputs?: InputDefinition[];
  workflowOutputs?: OutputDefinition[];
  expressionDescriptors: ExpressionDescriptorModel[];
  commitStrategies: CommitStrategyDescriptor[];
  logPersistenceStrategies: LogPersistenceStrategyDescriptor[];
  readOnly?: boolean;
  onChange: (nextActivity: ElsaFlowchartActivity | null) => void;
}

export function EmbeddedActivitySlotEditor({
  title,
  description,
  emptyLabel,
  activity,
  parentNodeId,
  descriptors,
  descriptorsMap,
  preferKind,
  workflowDefinitionId,
  variables,
  workflowInputs = [],
  workflowOutputs = [],
  expressionDescriptors,
  commitStrategies,
  logPersistenceStrategies,
  readOnly = false,
  onChange,
}: EmbeddedActivitySlotEditorProps) {
  const { triggerList, categorized } = useMemo(() => {
    const browsable = descriptors.filter((d) => d.isBrowsable !== false);
    const triggers =
      preferKind === 'Trigger'
        ? browsable
            .filter((d) => d.kind === 'Trigger')
            .sort((a, b) => (a.displayName || a.name || '').localeCompare(b.displayName || b.name || ''))
        : [];
    const rest =
      preferKind === 'Trigger' ? browsable.filter((d) => d.kind !== 'Trigger') : browsable;

    const groups = new Map<string, ActivityDescriptor[]>();
    for (const d of rest) {
      const cat = d.category || 'Other';
      const arr = groups.get(cat) ?? [];
      arr.push(d);
      groups.set(cat, arr);
    }

    const sortedGroups = [...groups.entries()]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([category, items]) => ({
        category,
        items: items.sort((a, b) =>
          (a.displayName || a.name || '').localeCompare(b.displayName || b.name || ''),
        ),
      }));

    return { triggerList: triggers, categorized: sortedGroups };
  }, [descriptors, preferKind]);

  const selectedType = activity?.type ?? '';
  const selectedDescriptor = selectedType ? descriptorsMap.get(selectedType) : undefined;
  const hasTypeInCatalog = Boolean(
    selectedType && descriptors.some((d) => d.typeName === selectedType && d.isBrowsable !== false),
  );

  const handleSelectType = (nextType: string) => {
    if (!nextType) {
      onChange(null);
      return;
    }
    const desc = descriptorsMap.get(nextType);
    if (desc) {
      onChange(createActivityFromDescriptor(desc, parentNodeId, { x: 0, y: 0 }, []));
      return;
    }
    if (nextType === 'Elsa.Event') {
      const id = createClientId('act');
      onChange({
        id,
        nodeId: `${parentNodeId}:${id}`,
        name: 'Event1',
        type: 'Elsa.Event',
        version: 1,
        customProperties: { canStartWorkflow: false, runAsynchronously: false },
        metadata: { displayText: 'Event' },
        eventName: {
          typeName: 'String',
          expression: { type: 'Literal', value: 'StateEvent' },
        },
      });
      return;
    }
    const id = createClientId('act');
    onChange({
      id,
      nodeId: `${parentNodeId}:${id}`,
      name: `${nextType.split('.').pop() || 'Activity'}1`,
      type: nextType,
      version: 1,
      customProperties: { canStartWorkflow: false, runAsynchronously: false },
      metadata: { displayText: nextType.split('.').pop() || nextType },
    });
  };

  // Fallback direct eventName editor when Elsa.Event descriptor isn't loaded (e.g. offline/mock)
  const showOfflineEventFallback = Boolean(
    activity && activity.type === 'Elsa.Event' && !selectedDescriptor,
  );
  const rawEventProp = activity ? getActivityProp(activity, 'eventName') : undefined;
  const fallbackEventName = isWrappedInputValue(rawEventProp)
    ? String(rawEventProp.expression?.value ?? '')
    : typeof rawEventProp === 'string'
      ? rawEventProp
      : '';

  return (
    <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-xs font-semibold text-foreground">{title}</p>
          {description ? (
            <p className="text-[10px] leading-snug text-muted-foreground">{description}</p>
          ) : null}
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {activity ? (
            <Badge variant="outline" className="font-mono text-[9px]">
              {activity.type.split('.').pop()}
            </Badge>
          ) : null}
          {activity && !readOnly ? (
            <Button
              type="button"
              size="icon-sm"
              variant="ghost"
              title={`Clear ${title}`}
              aria-label={`Clear ${title}`}
              onClick={() => onChange(null)}
              className="size-6 text-muted-foreground hover:text-destructive"
            >
              <Trash2 className="size-3" />
            </Button>
          ) : null}
        </div>
      </div>

      <div className="space-y-1">
        <Label className="text-[11px]">Activity Type</Label>
        <Select
          disabled={readOnly}
          value={selectedType}
          onChange={(e) => handleSelectType(e.target.value)}
        >
          <option value="">{emptyLabel}</option>
          {!hasTypeInCatalog && selectedType ? (
            <option value={selectedType}>
              {selectedDescriptor?.displayName || selectedType}
            </option>
          ) : null}
          {preferKind === 'Trigger' && !descriptors.some((d) => d.typeName === 'Elsa.Event') ? (
            <option value="Elsa.Event">Event (Elsa.Event)</option>
          ) : null}
          {triggerList.length > 0 ? (
            <optgroup label="Triggers">
              {triggerList.map((d) => (
                <option key={d.typeName} value={d.typeName}>
                  {d.displayName || d.name} ({d.typeName})
                </option>
              ))}
            </optgroup>
          ) : null}
          {categorized.map(({ category, items }) => (
            <optgroup key={category} label={category}>
              {items.map((d) => (
                <option key={d.typeName} value={d.typeName}>
                  {d.displayName || d.name} ({d.typeName})
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </div>

      {showOfflineEventFallback && activity ? (
        <div className="space-y-2 rounded-lg border border-border/70 bg-card p-2.5">
          <div className="space-y-1">
            <Label className="text-[11px]">Event Name</Label>
            <Input
              value={fallbackEventName}
              disabled={readOnly}
              onChange={(e) =>
                onChange(
                  setActivityProp(
                    {
                      ...activity,
                      metadata: { ...activity.metadata, displayText: e.target.value || 'Event' },
                    },
                    'eventName',
                    {
                      typeName: 'String',
                      expression: { type: 'Literal', value: e.target.value },
                    },
                  ),
                )
              }
              placeholder="e.g. PaymentReceived"
              className="h-8 font-mono text-xs"
            />
          </div>
        </div>
      ) : null}

      {activity && !showOfflineEventFallback ? (
        <div className="pt-1">
          <ActivityPropertyForm
            embedded
            hideLifecycleSwitches
            activity={activity}
            descriptor={selectedDescriptor}
            workflowDefinitionId={workflowDefinitionId}
            variables={variables}
            workflowInputs={workflowInputs}
            workflowOutputs={workflowOutputs}
            expressionDescriptors={expressionDescriptors}
            commitStrategies={commitStrategies}
            logPersistenceStrategies={logPersistenceStrategies}
            readOnly={readOnly}
            onChange={(nextAct) => onChange(nextAct)}
          />
        </div>
      ) : null}
    </div>
  );
}
