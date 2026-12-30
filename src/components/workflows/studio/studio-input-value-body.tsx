import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { InputDescriptor } from "@/api/generated/types/InputDescriptor"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Textarea } from "@/components/ui/textarea"
import {
  StudioInputBindingPicker,
  StudioOutputBindingPicker,
} from "@/components/workflows/studio/studio-binding-picker"
import { StudioLiteralInputControl } from "@/components/workflows/studio/studio-input-controls"
import { StudioJsExpressionEditor } from "@/components/workflows/studio/studio-js-expression-editor"
import { CodeInputControl } from "@/components/workflows/studio/studio-ui-hint-controls"
import {
  type DecodedActivityInput,
  writeActivityInputValue,
} from "@/lib/workflows/elsa-expression-codec"
import {
  shouldUseUiHintControl,
  type UiHintKind,
  type UiSpecMeta,
} from "@/lib/workflows/elsa-ui-hints"
import {
  coerceUiHintOutputValue,
  normalizeVariableRefId,
} from "@/lib/workflows/elsa-ui-value-codec"
import type { ElsaActivityJson, SelectOptionItem } from "@/lib/workflows/workflow-types"

export interface StudioInputValueBodyProps {
  activity: ElsaActivityJson
  descriptor: InputDescriptor
  decoded: DecodedActivityInput
  uiHintKind: UiHintKind
  uiSpecMeta: UiSpecMeta
  options: SelectOptionItem[]
  isLoadingOptions?: boolean
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  disabled: boolean
  onBindVariable: (varId: string) => void
  onChangeActivity: (next: ElsaActivityJson) => void
}

function toExpressionText(value: unknown): string {
  if (value === null || value === undefined) return ""
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? String(value)
    : JSON.stringify(value, null, 2)
}

type InputControlMode = "variable" | "output" | "literal" | "javascript" | "json" | "expression"

function resolveInputControlMode(
  decoded: DecodedActivityInput,
  uiHintKind: UiHintKind
): InputControlMode {
  if (decoded.syntax === "Variable") return "variable"
  const useUiHint = shouldUseUiHintControl(decoded.syntax, decoded.isWrapped, uiHintKind)
  if (useUiHint && uiHintKind === "variable-picker") return "variable"
  if (useUiHint && uiHintKind === "output-picker") return "output"
  if (useUiHint) return "literal"
  const lower = decoded.syntax.toLowerCase()
  if (lower === "javascript") return "javascript"
  if (lower === "object" || lower === "json") return "json"
  return "expression"
}

export function StudioInputValueBody(props: Readonly<StudioInputValueBodyProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { activity, descriptor, decoded, disabled, onChangeActivity } = props
  const mode = resolveInputControlMode(decoded, props.uiHintKind)

  const label = descriptor.displayName || descriptor.name
  const writeValue = (nextVal: unknown) => {
    const coerced = coerceUiHintOutputValue(nextVal, {
      uiHintKind: props.uiHintKind,
      syntax: decoded.syntax,
      previousValue: decoded.value,
    })
    onChangeActivity(writeActivityInputValue(activity, descriptor, { value: coerced }))
  }

  if (mode === "variable") {
    return (
      <StudioInputBindingPicker
        selectedVariableId={normalizeVariableRefId(decoded.value, decoded.memoryReferenceId)}
        variables={props.variables}
        disabled={disabled}
        onSelectVariable={props.onBindVariable}
      />
    )
  }
  if (mode === "output") {
    return (
      <StudioOutputBindingPicker
        boundId={typeof decoded.value === "string" ? decoded.value : ""}
        variables={props.variables}
        workflowOutputs={props.workflowOutputs}
        disabled={disabled}
        onSelect={(targetId) => writeValue(targetId ?? "")}
      />
    )
  }
  if (mode === "literal") {
    return (
      <StudioLiteralInputControl
        uiHintKind={props.uiHintKind}
        label={label}
        value={decoded.value}
        options={props.options}
        isLoadingOptions={props.isLoadingOptions}
        meta={props.uiSpecMeta}
        disabled={disabled}
        onChange={writeValue}
      />
    )
  }
  if (mode === "javascript") {
    return (
      <StudioJsExpressionEditor
        value={toExpressionText(decoded.value)}
        label={label}
        definitionId={props.definitionId}
        variables={props.variables}
        workflowInputs={props.workflowInputs}
        workflowOutputs={props.workflowOutputs}
        readOnly={disabled}
        onChange={writeValue}
      />
    )
  }
  if (mode === "json") {
    return (
      <CodeInputControl
        value={decoded.value}
        label={label}
        language="json"
        disabled={disabled}
        onChange={writeValue}
      />
    )
  }
  return (
    <Textarea
      rows={3}
      disabled={disabled}
      placeholder={workflowT("workflowsUi.studio.input.expressionPlaceholder", {
        syntax: decoded.syntax,
      })}
      value={toExpressionText(decoded.value)}
      onChange={(e) => writeValue(e.target.value)}
      className="font-mono text-xs"
    />
  )
}
