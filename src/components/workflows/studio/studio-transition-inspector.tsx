import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { ArrowRightIcon, Trash2Icon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { ExpressionDescriptorModel } from "@/api/generated/types/ExpressionDescriptorModel"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { StudioActivitySlotCard } from "@/components/workflows/studio/studio-activity-slot-picker"
import { StudioJsExpressionEditor } from "@/components/workflows/studio/studio-js-expression-editor"
import { type SubflowPathSegment, toPreferredContainerType } from "@/lib/workflows/elsa-subworkflow"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaStateMachineTransitionJson,
  ElsaWrappedInput,
  SelectOptionItem,
} from "@/lib/workflows/workflow-types"

export interface StudioTransitionInspectorProps {
  edge: ElsaCanvasEdge
  states: ElsaCanvasNode[]
  descriptorMap: Map<string, ActivityDescriptor>
  categorizedDescriptors: Array<{ category: string; items: ActivityDescriptor[] }>
  expressionDescriptors: ExpressionDescriptorModel[]
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  storageDriverOptions?: SelectOptionItem[]
  readOnly?: boolean
  onUpdateTransition: (
    edgeId: string,
    updater: (prev: ElsaStateMachineTransitionJson) => ElsaStateMachineTransitionJson
  ) => void
  onDeleteTransition: (edgeId: string) => void
  onCreateVariable?: (
    name: string,
    typeName: string,
    storageDriverTypeName?: string | null
  ) => string | null
  onOpenSubflow?: (segment: SubflowPathSegment) => void
}

function TransitionIdentityFields({
  tr,
  stateIds,
  readOnly,
  update,
}: Readonly<{
  tr: ElsaStateMachineTransitionJson
  stateIds: string[]
  readOnly?: boolean
  update: (fn: (prev: ElsaStateMachineTransitionJson) => ElsaStateMachineTransitionJson) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <Label className="text-xs">
            {workflowT("workflows.text.display_name", { defaultValue: "Display Name" })}
          </Label>
          <Input
            value={tr.displayName ?? ""}
            disabled={readOnly}
            placeholder={_resumeT("workflows.text.resume_7805aa076f", {
              defaultValue: "e.g. Approve",
            })}
            onChange={(e) => update((prev) => ({ ...prev, displayName: e.target.value || null }))}
            className="h-8 text-xs"
          />
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs">
            {workflowT("workflows.text.name_key", { defaultValue: "Name (Key)" })}
          </Label>
          <Input
            value={tr.name ?? ""}
            disabled={readOnly}
            placeholder="Transition1"
            onChange={(e) => update((prev) => ({ ...prev, name: e.target.value || null }))}
            className="h-8 font-mono text-xs"
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <div className="flex flex-col gap-1">
          <Label className="text-xs">
            {workflowT("workflows.text.from_state", { defaultValue: "From State" })}
          </Label>
          <Select
            value={stateIds.includes(tr.from) ? tr.from : null}
            disabled={readOnly}
            onValueChange={(val) => val && update((prev) => ({ ...prev, from: val }))}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {stateIds.map((id) => (
                <SelectItem key={id} value={id}>
                  {id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1">
          <Label className="text-xs">
            {workflowT("workflows.text.to_target_state", { defaultValue: "TO · Target State" })}
          </Label>
          <Select
            value={stateIds.includes(tr.to) ? tr.to : null}
            disabled={readOnly}
            onValueChange={(val) => val && update((prev) => ({ ...prev, to: val }))}
          >
            <SelectTrigger className="h-8 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {stateIds.map((id) => (
                <SelectItem key={id} value={id}>
                  {id}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
    </>
  )
}

function formatConditionValue(raw: unknown): string {
  if (typeof raw === "string" || typeof raw === "number" || typeof raw === "boolean") {
    return String(raw)
  }
  return "true"
}

function TransitionConditionSection({
  condition,
  props,
  onChange,
}: Readonly<{
  condition: ElsaWrappedInput | null | undefined
  props: StudioTransitionInspectorProps
  onChange: (next: ElsaWrappedInput | null) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const enabled = Boolean(condition)
  const syntax = condition?.expression?.type || "JavaScript"
  const valueStr = formatConditionValue(condition?.expression?.value)

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-muted/15 p-2.5">
      <div className="flex items-center justify-between gap-2">
        <div>
          <div className="text-xs font-semibold">
            {workflowT("workflows.text.only_if_condition", { defaultValue: "ONLY IF · Condition" })}
          </div>
          <p className="text-[10px] text-muted-foreground">
            {workflowT("workflows.text.guard_expression_when_false_the_trigger_re_arms", {
              defaultValue: "Guard expression; when false, the trigger re-arms.",
            })}
          </p>
        </div>
        <Switch
          checked={enabled}
          disabled={props.readOnly}
          onCheckedChange={(checked) =>
            onChange(
              checked
                ? { typeName: "Boolean", expression: { type: "JavaScript", value: "true" } }
                : null
            )
          }
        />
      </div>
      {enabled && (
        <div className="flex flex-col gap-2 rounded-lg border bg-card p-2">
          <Select
            value={syntax}
            disabled={props.readOnly}
            onValueChange={(s) =>
              s && onChange({ typeName: "Boolean", expression: { type: s, value: valueStr } })
            }
          >
            <SelectTrigger className="h-7 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="JavaScript">JavaScript</SelectItem>
              <SelectItem value="Literal">Literal</SelectItem>
              <SelectItem value="Liquid">Liquid</SelectItem>
            </SelectContent>
          </Select>
          {syntax === "JavaScript" ? (
            <StudioJsExpressionEditor
              value={valueStr}
              definitionId={props.definitionId}
              variables={props.variables}
              workflowInputs={props.workflowInputs}
              workflowOutputs={props.workflowOutputs}
              readOnly={props.readOnly}
              onChange={(val) =>
                onChange({ typeName: "Boolean", expression: { type: "JavaScript", value: val } })
              }
            />
          ) : (
            <Input
              value={valueStr}
              disabled={props.readOnly}
              onChange={(e) =>
                onChange({
                  typeName: "Boolean",
                  expression: { type: syntax, value: e.target.value },
                })
              }
              className="h-8 font-mono text-xs"
            />
          )}
        </div>
      )}
    </div>
  )
}

function resolveTransitionTitle(tr: ElsaStateMachineTransitionJson): string {
  return tr.displayName?.trim() || tr.name?.trim() || "Transition"
}

export function StudioTransitionInspector(props: Readonly<StudioTransitionInspectorProps>) {
  const { t: _resumeT } = useResumeTranslation()
  const { edge, states, readOnly } = props
  const tr = edge.data?.transition ?? { from: edge.source, to: edge.target }
  const update = (fn: (prev: ElsaStateMachineTransitionJson) => ElsaStateMachineTransitionJson) =>
    props.onUpdateTransition(edge.id, fn)
  const label = resolveTransitionTitle(tr)
  const slotShared = {
    descriptorMap: props.descriptorMap,
    categorizedDescriptors: props.categorizedDescriptors,
    expressionDescriptors: props.expressionDescriptors,
    definitionId: props.definitionId,
    variables: props.variables,
    workflowInputs: props.workflowInputs,
    workflowOutputs: props.workflowOutputs,
    storageDriverOptions: props.storageDriverOptions,
    readOnly,
    onCreateVariable: props.onCreateVariable,
  }
  const handleActionSubflow = props.onOpenSubflow
    ? (kind?: "flowchart" | "sequence") =>
        props.onOpenSubflow?.({
          nodeId: edge.id,
          slotKey: "action",
          ownerKind: "transition",
          label: `${label} · Action`,
          preferredContainerType: toPreferredContainerType(kind),
        })
    : undefined

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b px-3.5 py-3">
        <div className="min-w-0 flex-1">
          <div className="truncate text-sm font-semibold">{label}</div>
          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
            <span className="truncate font-mono">{tr.from}</span>
            <ArrowRightIcon className="size-3 shrink-0" />
            <span className="truncate font-mono">{tr.to}</span>
          </div>
        </div>
        {!readOnly && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title={_resumeT("workflows.text.resume_eed69b314c", {
              defaultValue: "Delete transition",
            })}
            onClick={() => props.onDeleteTransition(edge.id)}
          >
            <Trash2Icon className="size-4 text-destructive" />
          </Button>
        )}
      </div>
      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-3 p-3.5">
          <TransitionIdentityFields
            tr={tr}
            stateIds={states.map((s) => s.id)}
            readOnly={readOnly}
            update={update}
          />
          <StudioActivitySlotCard
            {...slotShared}
            title="WHEN · Trigger"
            hint="Leave empty for an automatic (immediate) transition."
            preferTriggers
            activity={tr.trigger ?? null}
            onChangeActivity={(next) => update((prev) => ({ ...prev, trigger: next }))}
          />
          <TransitionConditionSection
            condition={tr.condition}
            props={props}
            onChange={(next) => update((prev) => ({ ...prev, condition: next }))}
          />
          <StudioActivitySlotCard
            {...slotShared}
            title="THEN · Action"
            hint="Executes after source Exit and before target Entry."
            activity={tr.action ?? null}
            onChangeActivity={(next) => update((prev) => ({ ...prev, action: next }))}
            onOpenSubflow={handleActionSubflow}
          />
        </div>
      </ScrollArea>
    </div>
  )
}
