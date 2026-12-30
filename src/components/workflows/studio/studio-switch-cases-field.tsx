import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { PlusIcon, Trash2Icon } from "lucide-react"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { StudioJsExpressionEditor } from "@/components/workflows/studio/studio-js-expression-editor"
import { writeSwitchCases } from "@/lib/workflows/elsa-expression-codec"
import { extractSwitchCases } from "@/lib/workflows/elsa-port-resolver"
import type { ElsaActivityJson, SwitchCaseItem } from "@/lib/workflows/workflow-types"

export interface StudioSwitchCasesFieldProps {
  activity: ElsaActivityJson
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  readOnly?: boolean
  onChangeActivity: (next: ElsaActivityJson) => void
}

function SwitchCaseRow({
  switchCase,
  index,
  ctx,
}: Readonly<{
  switchCase: SwitchCaseItem
  index: number
  ctx: {
    definitionId?: string | null
    variables: VariableDefinition[]
    workflowInputs: InputDefinition[]
    workflowOutputs: OutputDefinition[]
    readOnly?: boolean
    onUpdate: (idx: number, patch: Partial<SwitchCaseItem>) => void
    onDelete: (idx: number) => void
  }
}>) {
  const { t: _resumeT } = useResumeTranslation()
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-2.5">
      <div className="flex items-center gap-1.5">
        <Input
          value={switchCase.label}
          disabled={ctx.readOnly}
          placeholder={_resumeT("workflows.text.resume_f954c66ef4", {
            defaultValue: "Outcome port label",
          })}
          onChange={(e) => ctx.onUpdate(index, { label: e.target.value })}
          className="h-7 min-w-0 flex-1 text-xs font-medium"
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          className="shrink-0"
          disabled={ctx.readOnly}
          onClick={() => ctx.onDelete(index)}
        >
          <Trash2Icon className="size-3.5 text-destructive" />
        </Button>
      </div>
      <StudioJsExpressionEditor
        value={
          typeof switchCase.condition.value === "string" ||
          typeof switchCase.condition.value === "number" ||
          typeof switchCase.condition.value === "boolean"
            ? String(switchCase.condition.value)
            : ""
        }
        label={
          switchCase.label ||
          _resumeT("workflowsUi.studio.switch.caseNumber", { number: index + 1 })
        }
        definitionId={ctx.definitionId}
        variables={ctx.variables}
        workflowInputs={ctx.workflowInputs}
        workflowOutputs={ctx.workflowOutputs}
        readOnly={ctx.readOnly}
        heightClass="h-[88px]"
        onChange={(nextVal) =>
          ctx.onUpdate(index, {
            condition: {
              type: switchCase.condition.type || "JavaScript",
              value: nextVal,
            },
          })
        }
      />
    </div>
  )
}

export function StudioSwitchCasesField(props: Readonly<StudioSwitchCasesFieldProps>) {
  const { t: _resumeT } = useResumeTranslation()
  const {
    activity,
    definitionId,
    variables,
    workflowInputs,
    workflowOutputs,
    readOnly,
    onChangeActivity,
  } = props
  const cases = extractSwitchCases(activity)
  const commitCases = (next: SwitchCaseItem[]) => onChangeActivity(writeSwitchCases(activity, next))

  const handleAddCase = () =>
    commitCases([
      ...cases,
      {
        label: _resumeT("workflowsUi.studio.switch.caseNumber", { number: cases.length + 1 }),
        condition: { type: "JavaScript", value: "true" },
      },
    ])

  const rowCtx = {
    definitionId,
    variables,
    workflowInputs,
    workflowOutputs,
    readOnly,
    onUpdate: (idx: number, patch: Partial<SwitchCaseItem>) =>
      commitCases(cases.map((item, i) => (i === idx ? { ...item, ...patch } : item))),
    onDelete: (idx: number) => commitCases(cases.filter((_, itemIdx) => itemIdx !== idx)),
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border bg-muted/25 p-3">
      <div className="flex items-center justify-between gap-2">
        <Label className="min-w-0 truncate text-xs font-semibold">
          {_resumeT("workflows.text.resume_588df39a1d", { defaultValue: "Switch Branch Cases" })}
        </Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          className="h-7 shrink-0 text-xs"
          disabled={readOnly}
          onClick={handleAddCase}
        >
          <PlusIcon className="size-3.5" />
          {_resumeT("workflows.text.resume_aad2d12bdc", { defaultValue: "Add Case" })}
        </Button>
      </div>
      {cases.length === 0 && (
        <p className="text-xs text-muted-foreground">
          {_resumeT("workflowsUi.studio.switch.emptyCases")}
        </p>
      )}
      {cases.map((switchCase, index) => (
        <SwitchCaseRow
          key={`switch-case-${index + 1}`}
          switchCase={switchCase}
          index={index}
          ctx={rowCtx}
        />
      ))}
    </div>
  )
}
