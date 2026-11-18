import { useEffect, useState } from 'react';
import { CheckCircle2, Eye, History, RotateCcw, Tag, Trash2, XCircle } from 'lucide-react';
import { Badge } from '@/core/components/ui/badge';
import { Button } from '@/core/components/ui/button';
import { Input } from '@/core/components/ui/input';
import { Label } from '@/core/components/ui/label';
import { ScrollArea } from '@/core/components/ui/scroll-area';
import { Select } from '@/core/components/ui/select';
import { Switch } from '@/core/components/ui/switch';
import { Textarea } from '@/core/components/ui/textarea';
import { formatDate } from '@/core/utils/format';
import { useShellConfigStore } from '@/core/store/use-shell-config-store';
import { checkWorkflowNameUnique } from '@/modules/workflows/api/elsa-api';
import {
  getWorkflowKindMeta,
  setInitialStateInDraft,
} from '@/modules/workflows/utils/flowchart-mapper';
import type {
  CommitStrategyDescriptor,
  IncidentStrategyDescriptor,
  LinkedWorkflowDefinitionSummary,
  WorkflowActivationStrategyDescriptor,
  WorkflowLabelModel,
  WorkflowStudioDraftState,
} from '@/modules/workflows/types/elsa.types';

interface WorkflowSettingsPanelProps {
  draft: WorkflowStudioDraftState;
  activationStrategies: WorkflowActivationStrategyDescriptor[];
  incidentStrategies: IncidentStrategyDescriptor[];
  commitStrategies: CommitStrategyDescriptor[];
  allLabels: WorkflowLabelModel[];
  versions: LinkedWorkflowDefinitionSummary[];
  readOnly?: boolean;
  onUpdateDraft: (patch: Partial<WorkflowStudioDraftState>) => void;
  onSelectVersion?: (version: number) => void;
  onRevertVersion?: (version: number) => void;
  onDeleteVersion?: (version: number) => void;
  isReverting?: boolean;
  isDeletingVersion?: boolean;
}

export function WorkflowSettingsPanel({
  draft,
  activationStrategies,
  incidentStrategies,
  commitStrategies,
  allLabels,
  versions,
  readOnly = false,
  onUpdateDraft,
  onSelectVersion,
  onRevertVersion,
  onDeleteVersion,
  isReverting = false,
  isDeletingVersion = false,
}: WorkflowSettingsPanelProps) {
  const language = useShellConfigStore((state) => state.language);
  const [nameUnique, setNameUnique] = useState<boolean | null>(null);
  const [outcomeInput, setOutcomeInput] = useState('');

  useEffect(() => {
    const trimmed = draft.name.trim();
    if (!trimmed) {
      setNameUnique(null);
      return;
    }
    let cancelled = false;
    const timer = window.setTimeout(() => {
      void checkWorkflowNameUnique(trimmed, draft.definitionId)
        .then((ok) => {
          if (!cancelled) setNameUnique(ok);
        })
        .catch(() => {
          if (!cancelled) setNameUnique(null);
        });
    }, 350);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [draft.name, draft.definitionId]);

  const toggleLabel = (labelId: string) => {
    if (readOnly) return;
    const exists = draft.labelIds.includes(labelId);
    onUpdateDraft({
      labelIds: exists
        ? draft.labelIds.filter((id) => id !== labelId)
        : [...draft.labelIds, labelId],
    });
  };

  const addOutcome = () => {
    const trimmed = outcomeInput.trim();
    if (!trimmed || draft.outcomes.includes(trimmed)) return;
    onUpdateDraft({ outcomes: [...draft.outcomes, trimmed] });
    setOutcomeInput('');
  };

  const kindMeta = getWorkflowKindMeta(draft.workflowKind ?? 'flowchart');

  return (
    <ScrollArea
      className="min-h-0 flex-1"
      viewportClassName="[&>div]:!block [&>div]:min-w-0 [&>div]:w-full"
    >
      <div className="min-w-0 space-y-4 p-3">
        {/* General */}
        <div className="min-w-0 space-y-3 rounded-xl border border-border/80 bg-background/60 p-3">
          <div className="flex min-w-0 items-center justify-between gap-2">
            <p className="shrink-0 text-xs font-semibold text-foreground">Definition Metadata</p>
            <Badge variant="outline" className="min-w-0 max-w-full truncate font-mono text-[10px]">
              {kindMeta.label} · {kindMeta.rootType}
            </Badge>
          </div>

          {draft.workflowKind === 'statemachine' ? (
            <div className="space-y-1.5">
              <Label className="text-[11px]">Initial State</Label>
              <Select
                disabled={readOnly || draft.states.length === 0}
                value={draft.initialState}
                onChange={(e) => {
                  const target = draft.states.find((s) => s.name === e.target.value);
                  if (target) {
                    const next = setInitialStateInDraft(draft, target.id);
                    onUpdateDraft({
                      initialState: next.initialState,
                      states: next.states,
                    });
                  }
                }}
              >
                {draft.states.length === 0 ? (
                  <option value="">No states defined</option>
                ) : (
                  draft.states.map((st) => (
                    <option key={st.id} value={st.name}>
                      {st.metadata?.displayText || st.name} ({st.name})
                    </option>
                  ))
                )}
              </Select>
            </div>
          ) : null}

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <Label className="text-[11px]">Workflow Name</Label>
              {nameUnique === true ? (
                <span className="inline-flex items-center gap-1 text-[10px] text-success">
                  <CheckCircle2 className="size-3" />
                  Unique
                </span>
              ) : nameUnique === false ? (
                <span className="inline-flex items-center gap-1 text-[10px] text-destructive">
                  <XCircle className="size-3" />
                  Name in use
                </span>
              ) : null}
            </div>
            <Input
              value={draft.name}
              disabled={readOnly}
              onChange={(e) => onUpdateDraft({ name: e.target.value })}
              className="h-8 text-xs"
            />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px]">Definition ID</Label>
            <Input value={draft.definitionId} disabled className="h-8 font-mono text-[11px]" />
          </div>

          <div className="space-y-1.5">
            <Label className="text-[11px]">Description</Label>
            <Textarea
              rows={2}
              value={draft.description}
              disabled={readOnly}
              onChange={(e) => onUpdateDraft({ description: e.target.value })}
              placeholder="Describe what this workflow automates..."
              className="text-xs"
            />
          </div>
        </div>

        {/* Runtime Strategies */}
        <div className="space-y-3 rounded-xl border border-border/80 bg-background/60 p-3">
          <p className="text-xs font-semibold text-foreground">Runtime Strategies</p>

          <div className="space-y-1">
            <Label className="text-[11px]">Activation Strategy</Label>
            <Select
              disabled={readOnly}
              value={draft.activationStrategyType}
              onChange={(e) => onUpdateDraft({ activationStrategyType: e.target.value })}
            >
              {activationStrategies.map((s) => (
                <option key={s.typeName} value={s.typeName}>
                  {s.displayName}
                </option>
              ))}
            </Select>
          </div>

          <div className="space-y-1">
            <Label className="text-[11px]">Incident Strategy</Label>
            <Select
              disabled={readOnly}
              value={draft.incidentStrategyType}
              onChange={(e) => onUpdateDraft({ incidentStrategyType: e.target.value })}
            >
              {incidentStrategies.map((s) => (
                <option key={s.typeName} value={s.typeName}>
                  {s.displayName}
                </option>
              ))}
            </Select>
          </div>

          {commitStrategies.length > 0 ? (
            <div className="space-y-1">
              <Label className="text-[11px]">Commit Strategy</Label>
              <Select
                disabled={readOnly}
                value={draft.commitStrategyName}
                onChange={(e) => onUpdateDraft({ commitStrategyName: e.target.value })}
              >
                <option value="">System Default</option>
                {commitStrategies.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.displayName}
                  </option>
                ))}
              </Select>
            </div>
          ) : null}

          <div className="flex items-center justify-between pt-1">
            <div>
              <p className="text-[11px] font-medium text-foreground">Usable as Activity</p>
              <p className="text-[10px] text-muted-foreground">Expose this workflow as a child activity</p>
            </div>
            <Switch
              disabled={readOnly}
              checked={draft.usableAsActivity}
              onCheckedChange={(checked) => onUpdateDraft({ usableAsActivity: checked })}
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <p className="text-[11px] font-medium text-foreground">Auto-Update Consumers</p>
              <p className="text-[10px] text-muted-foreground">Sync parent workflows on publish</p>
            </div>
            <Switch
              disabled={readOnly}
              checked={draft.autoUpdateConsumingWorkflows}
              onCheckedChange={(checked) =>
                onUpdateDraft({ autoUpdateConsumingWorkflows: checked })
              }
            />
          </div>
        </div>

        {/* Outcomes */}
        <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
          <p className="text-xs font-semibold text-foreground">Outcomes</p>
          {!readOnly ? (
            <div className="flex gap-1.5">
              <Input
                value={outcomeInput}
                onChange={(e) => setOutcomeInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addOutcome();
                  }
                }}
                placeholder="e.g. Approved"
                className="h-8 text-xs"
              />
              <Button type="button" size="sm" variant="outline" onClick={addOutcome}>
                Add
              </Button>
            </div>
          ) : null}
          <div className="flex flex-wrap gap-1.5">
            {draft.outcomes.length === 0 ? (
              <span className="text-[11px] text-muted-foreground">No custom outcomes</span>
            ) : (
              draft.outcomes.map((outcome) => (
                <Badge key={outcome} variant="outline" className="gap-1">
                  {outcome}
                  {!readOnly ? (
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateDraft({ outcomes: draft.outcomes.filter((o) => o !== outcome) })
                      }
                      className="ml-0.5 text-muted-foreground hover:text-destructive"
                    >
                      ×
                    </button>
                  ) : null}
                </Badge>
              ))
            )}
          </div>
        </div>

        {/* Labels */}
        {allLabels.length > 0 ? (
          <div className="space-y-2.5 rounded-xl border border-border/80 bg-background/60 p-3">
            <div className="flex items-center gap-1.5">
              <Tag className="size-3.5 text-primary" />
              <p className="text-xs font-semibold text-foreground">Labels</p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {allLabels.map((lbl) => {
                const selected = draft.labelIds.includes(lbl.id);
                return (
                  <button
                    key={lbl.id}
                    type="button"
                    disabled={readOnly}
                    onClick={() => toggleLabel(lbl.id)}
                    className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors ${
                      selected
                        ? 'border-primary bg-primary/12 text-primary'
                        : 'border-border bg-card text-muted-foreground hover:border-foreground/30'
                    }`}
                  >
                    {lbl.name}
                  </button>
                );
              })}
            </div>
          </div>
        ) : null}

        {/* Version History */}
        {versions.length > 0 ? (
          <div className="space-y-2 rounded-xl border border-border/80 bg-background/60 p-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <History className="size-3.5 text-primary" />
                <p className="text-xs font-semibold text-foreground">Version History</p>
              </div>
              <Badge variant="outline" className="px-1.5 py-0 text-[9px] tabular">
                {versions.length} versions
              </Badge>
            </div>
            <div className="space-y-1.5">
              {[...versions]
                .sort((a, b) => Number(b.version ?? 0) - Number(a.version ?? 0))
                .map((ver) => {
                  const verNum = Number(ver.version ?? 1);
                  const isViewing = verNum === draft.version;
                  const canDelete =
                    !readOnly && Boolean(onDeleteVersion) && !ver.isLatest && versions.length > 1;

                  return (
                    <div
                      key={ver.id ?? verNum}
                      className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-1.5 transition-colors ${
                        isViewing ? 'border-primary/60 bg-primary/5' : 'border-border/60'
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1">
                          <span className="font-mono text-xs font-semibold text-foreground tabular">
                            v{verNum}
                          </span>
                          {isViewing ? (
                            <Badge variant="outline" className="border-primary/50 px-1.5 py-0 text-[9px] text-primary">
                              Viewing
                            </Badge>
                          ) : null}
                          {ver.isPublished ? (
                            <Badge variant="success" className="px-1.5 py-0 text-[9px]">
                              Published
                            </Badge>
                          ) : null}
                          {ver.isLatest ? (
                            <Badge variant="info" className="px-1.5 py-0 text-[9px]">
                              Latest
                            </Badge>
                          ) : null}
                        </div>
                        <p className="text-[10px] text-muted-foreground">
                          {ver.createdAt ? formatDate(ver.createdAt, language) : '—'}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        {onSelectVersion && !isViewing ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            title={`View version v${verNum}`}
                            onClick={() => onSelectVersion(verNum)}
                            className="h-7 px-2 text-[11px]"
                          >
                            <Eye className="size-3" />
                            View
                          </Button>
                        ) : null}
                        {!readOnly && onRevertVersion && !ver.isLatest ? (
                          <Button
                            size="sm"
                            variant="ghost"
                            title={`Revert latest to v${verNum}`}
                            disabled={isReverting}
                            onClick={() => onRevertVersion(verNum)}
                            className="h-7 px-2 text-[11px]"
                          >
                            <RotateCcw className="size-3" />
                            Revert
                          </Button>
                        ) : null}
                        {canDelete ? (
                          <Button
                            size="icon-sm"
                            variant="ghost"
                            title={`Delete version v${verNum}`}
                            disabled={isDeletingVersion}
                            onClick={() => onDeleteVersion?.(verNum)}
                            className="size-7 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="size-3" />
                          </Button>
                        ) : null}
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        ) : null}
      </div>
    </ScrollArea>
  );
}
