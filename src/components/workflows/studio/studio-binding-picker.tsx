import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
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

import { formatClrTypeShortName } from "@/lib/workflows/elsa-expression-codec"

const VAR_PREFIX = "var:"
const OUTPUT_PREFIX = "output:"
const NONE_VALUE = "__none__"

const TRIGGER_CLASS =
  "h-auto min-h-8 w-full whitespace-normal py-1.5 text-left text-xs *:data-[slot=select-value]:line-clamp-none *:data-[slot=select-value]:min-w-0 *:data-[slot=select-value]:flex-wrap"
const ITEM_CLASS = "items-start py-1.5 whitespace-normal **:whitespace-normal"

function resolveVarKey(variable: VariableDefinition): string {
  return variable.id || variable.name || ""
}

function resolveOptionalType(rawType: unknown): string | null {
  if (!rawType) return null
  if (typeof rawType === "string" && !rawType.trim()) return null
  return formatClrTypeShortName(rawType)
}

function BindingDisplayLabel({
  name,
  typeLabel,
}: Readonly<{
  name: string
  typeLabel?: string | null
}>) {
  return (
    <span className="inline-flex min-w-0 max-w-full flex-wrap items-baseline gap-x-1.5 gap-y-0.5 text-left leading-snug whitespace-normal wrap-anywhere">
      <span className="font-medium text-foreground">{name}</span>
      {typeLabel && (
        <span className="font-mono text-[10px] text-muted-foreground">({typeLabel})</span>
      )}
    </span>
  )
}

function UnboundLabel() {
  const { t: workflowT } = useWorkflowTranslation()
  return <span className="text-muted-foreground">{workflowT("workflows.text.not_bound")}</span>
}

function renderOutputSelectedValue(
  matchedVar: VariableDefinition | undefined,
  matchedOut: OutputDefinition | undefined
) {
  if (matchedVar) {
    return (
      <BindingDisplayLabel
        name={matchedVar.name || resolveVarKey(matchedVar)}
        typeLabel={resolveOptionalType(matchedVar.typeName)}
      />
    )
  }
  if (matchedOut) {
    const outName = matchedOut.name!.trim()
    return (
      <BindingDisplayLabel
        name={matchedOut.displayName || outName}
        typeLabel={resolveOptionalType(matchedOut.type)}
      />
    )
  }
  return <UnboundLabel />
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
}: Readonly<StudioInputBindingPickerProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const validVars = variables.filter((v) => Boolean(resolveVarKey(v)))
  const matchedVar = validVars.find((v) => resolveVarKey(v) === selectedVariableId)
  const resolvedPlaceholder =
    placeholder ??
    workflowT(
      validVars.length === 0 ? "workflows.text.no_variables" : "workflows.text.select_variable"
    )

  return (
    <Select
      value={matchedVar ? resolveVarKey(matchedVar) : null}
      disabled={disabled || validVars.length === 0}
      onValueChange={(next) => {
        if (next) onSelectVariable(next)
      }}
    >
      <SelectTrigger className={TRIGGER_CLASS}>
        <SelectValue placeholder={resolvedPlaceholder}>
          {matchedVar ? (
            <BindingDisplayLabel
              name={matchedVar.name || resolveVarKey(matchedVar)}
              typeLabel={resolveOptionalType(matchedVar.typeName)}
            />
          ) : null}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="studio-inspector-options">
        {validVars.map((v) => {
          const id = resolveVarKey(v)
          return (
            <SelectItem key={id} value={id} className={ITEM_CLASS}>
              <BindingDisplayLabel
                name={v.name || id}
                typeLabel={resolveOptionalType(v.typeName)}
              />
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
}: Readonly<StudioOutputBindingPickerProps>) {
  const { t: workflowT } = useWorkflowTranslation()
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
      <SelectTrigger className={TRIGGER_CLASS}>
        <SelectValue
          placeholder={workflowT("workflows.text.bind_output_to_variable_or_output", {
            defaultValue: "Bind output to variable or output...",
          })}
        >
          {renderOutputSelectedValue(matchedVar, matchedOut)}
        </SelectValue>
      </SelectTrigger>
      <SelectContent className="studio-inspector-options">
        <SelectItem value={NONE_VALUE} className={ITEM_CLASS}>
          {workflowT("workflows.text.not_bound", { defaultValue: "(Not bound)" })}
        </SelectItem>
        {validVars.length > 0 && (
          <SelectGroup>
            <SelectLabel>
              {workflowT("workflows.text.variables", { defaultValue: "Variables" })}
            </SelectLabel>
            {validVars.map((v) => {
              const id = resolveVarKey(v)
              return (
                <SelectItem
                  key={`${VAR_PREFIX}${id}`}
                  value={`${VAR_PREFIX}${id}`}
                  className={ITEM_CLASS}
                >
                  <BindingDisplayLabel
                    name={v.name || id}
                    typeLabel={resolveOptionalType(v.typeName)}
                  />
                </SelectItem>
              )
            })}
          </SelectGroup>
        )}
        {validVars.length > 0 && validOutputs.length > 0 && <SelectSeparator />}
        {validOutputs.length > 0 && (
          <SelectGroup>
            <SelectLabel>
              {workflowT("workflows.text.workflow_outputs", { defaultValue: "Workflow Outputs" })}
            </SelectLabel>
            {validOutputs.map((out) => {
              const name = out.name!.trim()
              return (
                <SelectItem
                  key={`${OUTPUT_PREFIX}${name}`}
                  value={`${OUTPUT_PREFIX}${name}`}
                  className={ITEM_CLASS}
                >
                  <BindingDisplayLabel
                    name={out.displayName || name}
                    typeLabel={resolveOptionalType(out.type)}
                  />
                </SelectItem>
              )
            })}
          </SelectGroup>
        )}
      </SelectContent>
    </Select>
  )
}
