import * as React from "react"
import type { ExpressionDescriptorModel } from "@/api/generated/types/ExpressionDescriptorModel"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { InputDescriptor } from "@/api/generated/types/InputDescriptor"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { StudioInputValueBody } from "@/components/workflows/studio/studio-input-value-body"
import { useActivityPropertyOptions } from "@/hooks/use-workflow-catalog"
import { extractStaticUiOptions } from "@/lib/workflows/elsa-api-parsers"
import {
  readActivityInputValue,
  serializeElsaVariableRef,
  writeActivityInputValue,
} from "@/lib/workflows/elsa-expression-codec"
import type { ElsaActivityJson } from "@/lib/workflows/workflow-types"

const SERVER_OPTION_HINTS = new Set(["dropdown", "check-list", "radiolist"])

function buildSyntaxChoices(
  expressionDescriptors: ExpressionDescriptorModel[]
) {
  const base = expressionDescriptors
    .filter((item) => item.type !== "Input")
    .map((item) => ({
      value: item.type,
      label: item.displayName || item.type,
    }))
  if (!base.some((b) => b.value === "Literal")) {
    base.unshift({ value: "Literal", label: "Literal" })
  }
  if (!base.some((b) => b.value === "Variable")) {
    base.push({ value: "Variable", label: "Variable" })
  }
  if (!base.some((b) => b.value === "JavaScript")) {
    base.push({ value: "JavaScript", label: "JavaScript" })
  }
  return base
}

function InputFieldHeader({
  title,
  typeName,
  syntax,
  isWrapped,
  disabled,
  syntaxChoices,
  onChangeSyntax,
}: {
  title: string
  typeName: string
  syntax: string
  isWrapped: boolean
  disabled: boolean
  syntaxChoices: Array<{ value: string; label: string }>
  onChangeSyntax: (nextSyntax: string) => void
}) {
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="flex min-w-0 items-center gap-1.5">
        <Label className="truncate text-xs font-semibold">{title}</Label>
        <span className="shrink-0 rounded bg-muted px-1 py-0.2 font-mono text-[10px] text-muted-foreground">
          {typeName}
        </span>
      </div>
      {isWrapped && (
        <Select
          value={syntax}
          disabled={disabled}
          onValueChange={(nextSyntax) => {
            if (nextSyntax) onChangeSyntax(nextSyntax)
          }}
        >
          <SelectTrigger
            size="sm"
            className="h-6 max-w-[120px] shrink-0 px-2 text-[11px]"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent align="end">
            {syntaxChoices.map((choice) => (
              <SelectItem key={choice.value} value={choice.value}>
                {choice.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      )}
    </div>
  )
}

export interface StudioInputFieldProps {
  activity: ElsaActivityJson
  descriptor: InputDescriptor
  expressionDescriptors: ExpressionDescriptorModel[]
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  readOnly?: boolean
  onChangeActivity: (next: ElsaActivityJson) => void
}

function useResolvedInputOptions(
  activityType: string,
  descriptor: InputDescriptor,
  uiHint: string
) {
  const staticOptions = React.useMemo(
    () => extractStaticUiOptions(descriptor),
    [descriptor]
  )
  const dynamicQuery = useActivityPropertyOptions({
    activityTypeName: activityType,
    propertyName: descriptor.name,
    enabled: staticOptions.length === 0 && SERVER_OPTION_HINTS.has(uiHint),
  })
  return staticOptions.length > 0 ? staticOptions : (dynamicQuery.data ?? [])
}

export function StudioInputField(props: StudioInputFieldProps) {
  const { activity, descriptor, expressionDescriptors, variables, workflowInputs } =
    props
  const decoded = readActivityInputValue(activity, descriptor)
  const uiHint = descriptor.uiHint || "singleline"
  const options = useResolvedInputOptions(activity.type, descriptor, uiHint)
  const disabled = Boolean(props.readOnly || descriptor.isReadOnly)
  const syntaxChoices = React.useMemo(
    () => buildSyntaxChoices(expressionDescriptors),
    [expressionDescriptors]
  )

  const bindVariable = (varId: string) => {
    const matched = variables.find((v) => (v.id || v.name) === varId)
    const varRef = serializeElsaVariableRef(
      matched ?? { id: varId, name: varId }
    )
    props.onChangeActivity(
      writeActivityInputValue(activity, descriptor, {
        syntax: "Variable",
        value: decoded.isWrapped ? JSON.stringify(varRef) : varRef,
      })
    )
  }

  const title = descriptor.displayName || descriptor.name || ""

  return (
    <div className="flex flex-col gap-1.5 rounded-xl border bg-muted/15 p-2.5">
      <InputFieldHeader
        title={title}
        typeName={decoded.typeName}
        syntax={decoded.syntax}
        isWrapped={decoded.isWrapped}
        disabled={disabled}
        syntaxChoices={syntaxChoices}
        onChangeSyntax={(syntax) =>
          props.onChangeActivity(writeActivityInputValue(activity, descriptor, { syntax }))
        }
      />
      {descriptor.description && (
        <p className="break-words text-[11px] leading-snug text-muted-foreground">
          {descriptor.description}
        </p>
      )}
      <StudioInputValueBody
        activity={activity}
        descriptor={descriptor}
        decoded={decoded}
        uiHint={uiHint}
        options={options}
        definitionId={props.definitionId}
        variables={variables}
        workflowInputs={workflowInputs}
        workflowOutputs={props.workflowOutputs}
        disabled={disabled}
        onBindVariable={bindVariable}
        onChangeActivity={props.onChangeActivity}
      />
    </div>
  )
}
