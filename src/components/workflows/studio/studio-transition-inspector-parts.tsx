import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { StudioJsExpressionEditor } from "@/components/workflows/studio/studio-js-expression-editor"
import type {
  ElsaStateMachineTransitionJson,
  ElsaWrappedInput,
} from "@/lib/workflows/workflow-types"

export function TransitionIdentityFields({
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
            <SelectContent className="studio-inspector-options">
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
            <SelectContent className="studio-inspector-options">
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

export function TransitionConditionSection({
  condition,
  definitionId,
  variables,
  workflowInputs,
  workflowOutputs,
  readOnly,
  onChange,
}: Readonly<{
  condition: ElsaWrappedInput | null | undefined
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  readOnly?: boolean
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
          disabled={readOnly}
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
            disabled={readOnly}
            onValueChange={(s) =>
              s && onChange({ typeName: "Boolean", expression: { type: s, value: valueStr } })
            }
          >
            <SelectTrigger className="h-7 w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent className="studio-inspector-options">
              <SelectItem value="JavaScript">
                {workflowT("workflowsUi.studio.syntax.javascript")}
              </SelectItem>
              <SelectItem value="Literal">
                {workflowT("workflowsUi.studio.syntax.literal")}
              </SelectItem>
              <SelectItem value="Liquid">
                {workflowT("workflowsUi.studio.syntax.liquid")}
              </SelectItem>
            </SelectContent>
          </Select>
          {syntax === "JavaScript" ? (
            <StudioJsExpressionEditor
              value={valueStr}
              definitionId={definitionId}
              variables={variables}
              workflowInputs={workflowInputs}
              workflowOutputs={workflowOutputs}
              readOnly={readOnly}
              onChange={(val) =>
                onChange({ typeName: "Boolean", expression: { type: "JavaScript", value: val } })
              }
            />
          ) : (
            <Input
              value={valueStr}
              disabled={readOnly}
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
