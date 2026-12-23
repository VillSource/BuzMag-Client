import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

const VAR_PREFIX = "var:"
const OUTPUT_PREFIX = "output:"
const NONE_VALUE = "__none__"

function resolveVarKey(variable: VariableDefinition): string {
  return variable.id || variable.name || ""
}

export interface StudioInputBindingPickerProps {
  selectedVariableId: string
  variables: VariableDefinition[]
  disabled?: boolean
  placeholder?: string
  onSelectVariable: (variableId: string) => void
}

export function StudioInputBindingPicker({
  selectedVariableId,
  variables,
  disabled,
  placeholder,
  onSelectVariable,
}: StudioInputBindingPickerProps) {
  const validVars = variables.filter((v) => Boolean(resolveVarKey(v)))
  const matchedVar = validVars.find(
    (v) => resolveVarKey(v) === selectedVariableId
  )
  const resolvedPlaceholder =
    placeholder ??
    (validVars.length === 0 ? "No variables defined" : "Select variable...")

  return (
    <Select
      value={matchedVar ? resolveVarKey(matchedVar) : null}
      disabled={disabled || validVars.length === 0}
      onValueChange={(next) => {
        if (next) onSelectVariable(next)
      }}
    >
      <SelectTrigger className="w-full text-xs">
        <SelectValue placeholder={resolvedPlaceholder} />
      </SelectTrigger>
      <SelectContent>
        {validVars.map((v) => {
          const id = resolveVarKey(v)
          return (
            <SelectItem key={id} value={id}>
              {v.name || id}
            </SelectItem>
          )
        })}
      </SelectContent>
    </Select>
  )
}

export interface StudioOutputBindingPickerProps {
  boundId: string
  variables: VariableDefinition[]
  workflowOutputs: OutputDefinition[]
  disabled?: boolean
  onSelect: (targetId: string | null) => void
}

export function StudioOutputBindingPicker({
  boundId,
  variables,
  workflowOutputs,
  disabled,
  onSelect,
}: StudioOutputBindingPickerProps) {
  const validVars = variables.filter((v) => Boolean(resolveVarKey(v)))
  const validOutputs = workflowOutputs.filter((o) => Boolean(o.name?.trim()))
  const hasAny = validVars.length > 0 || validOutputs.length > 0
  const matchedVar = validVars.find((v) => resolveVarKey(v) === boundId)
  const matchedOut = validOutputs.find((o) => o.name?.trim() === boundId)

  let selectValue = NONE_VALUE
  if (matchedVar) {
    selectValue = `${VAR_PREFIX}${resolveVarKey(matchedVar)}`
  } else if (matchedOut) {
    selectValue = `${OUTPUT_PREFIX}${matchedOut.name!.trim()}`
  }

  return (
    <Select
      value={selectValue}
      disabled={disabled || !hasAny}
      onValueChange={(raw) => {
        if (!raw || raw === NONE_VALUE) {
          onSelect(null)
        } else if (raw.startsWith(VAR_PREFIX)) {
          onSelect(raw.slice(VAR_PREFIX.length))
        } else if (raw.startsWith(OUTPUT_PREFIX)) {
          onSelect(raw.slice(OUTPUT_PREFIX.length))
        }
      }}
    >
      <SelectTrigger className="w-full text-xs">
        <SelectValue placeholder="Bind output to variable or output..." />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={NONE_VALUE}>(Not bound)</SelectItem>
        {validVars.length > 0 && (
          <SelectGroup>
            <SelectLabel>Variables</SelectLabel>
            {validVars.map((v) => {
              const id = resolveVarKey(v)
              return (
                <SelectItem key={`${VAR_PREFIX}${id}`} value={`${VAR_PREFIX}${id}`}>
                  {v.name || id}
                </SelectItem>
              )
            })}
          </SelectGroup>
        )}
        {validVars.length > 0 && validOutputs.length > 0 && <SelectSeparator />}
        {validOutputs.length > 0 && (
          <SelectGroup>
            <SelectLabel>Workflow Outputs</SelectLabel>
            {validOutputs.map((out) => {
              const name = out.name!.trim()
              return (
                <SelectItem
                  key={`${OUTPUT_PREFIX}${name}`}
                  value={`${OUTPUT_PREFIX}${name}`}
                >
                  {out.displayName || name}
                </SelectItem>
              )
            })}
          </SelectGroup>
        )}
      </SelectContent>
    </Select>
  )
}
