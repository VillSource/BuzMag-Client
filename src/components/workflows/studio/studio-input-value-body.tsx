import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { InputDescriptor } from "@/api/generated/types/InputDescriptor"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Textarea } from "@/components/ui/textarea"
import { StudioInputBindingPicker } from "@/components/workflows/studio/studio-binding-picker"
import { StudioLiteralInputControl } from "@/components/workflows/studio/studio-input-controls"
import { StudioJsExpressionEditor } from "@/components/workflows/studio/studio-js-expression-editor"
import {
  type DecodedActivityInput,
  writeActivityInputValue,
} from "@/lib/workflows/elsa-expression-codec"
import type {
  ElsaActivityJson,
  SelectOptionItem,
} from "@/lib/workflows/workflow-types"

export interface StudioInputValueBodyProps {
  activity: ElsaActivityJson
  descriptor: InputDescriptor
  decoded: DecodedActivityInput
  uiHint: string
  options: SelectOptionItem[]
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  disabled: boolean
  onBindVariable: (varId: string) => void
  onChangeActivity: (next: ElsaActivityJson) => void
}

function toExpressionText(value: unknown): string {
  if (typeof value === "object" && value !== null) {
    return JSON.stringify(value, null, 2)
  }
  return String(value ?? "")
}

type InputControlMode = "variable" | "literal" | "javascript" | "expression"

function resolveInputControlMode(
  decoded: DecodedActivityInput,
  uiHint: string
): InputControlMode {
  const hint = uiHint.toLowerCase()
  if (
    decoded.syntax === "Variable" ||
    (!decoded.isWrapped && hint === "variable-picker")
  ) {
    return "variable"
  }
  if (decoded.syntax === "Literal" || !decoded.isWrapped) return "literal"
  if (decoded.syntax.toLowerCase() === "javascript") return "javascript"
  return "expression"
}

export function StudioInputValueBody(props: StudioInputValueBodyProps) {
  const { activity, descriptor, decoded, disabled, onChangeActivity } = props
  const mode = resolveInputControlMode(decoded, props.uiHint)

  if (mode === "variable") {
    return (
      <StudioInputBindingPicker
        selectedVariableId={decoded.memoryReferenceId}
        variables={props.variables}
        disabled={disabled}
        onSelectVariable={props.onBindVariable}
      />
    )
  }

  if (mode === "literal") {
    return (
      <StudioLiteralInputControl
        uiHint={props.uiHint}
        typeName={decoded.typeName}
        value={decoded.value}
        options={props.options}
        disabled={disabled}
        onChange={(nextVal) =>
          onChangeActivity(
            writeActivityInputValue(activity, descriptor, { value: nextVal })
          )
        }
      />
    )
  }

  const exprText = toExpressionText(decoded.value)
  if (mode === "javascript") {
    return (
      <StudioJsExpressionEditor
        value={exprText}
        label={descriptor.displayName || descriptor.name}
        definitionId={props.definitionId}
        variables={props.variables}
        workflowInputs={props.workflowInputs}
        workflowOutputs={props.workflowOutputs}
        readOnly={disabled}
        onChange={(nextVal) =>
          onChangeActivity(
            writeActivityInputValue(activity, descriptor, { value: nextVal })
          )
        }
      />
    )
  }

  return (
    <Textarea
      rows={3}
      disabled={disabled}
      placeholder={`Enter ${decoded.syntax} expression...`}
      value={exprText}
      onChange={(e) =>
        onChangeActivity(
          writeActivityInputValue(activity, descriptor, {
            value: e.target.value,
          })
        )
      }
      className="font-mono text-xs"
    />
  )
}
