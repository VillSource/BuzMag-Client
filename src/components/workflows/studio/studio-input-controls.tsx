import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import type * as React from "react"
import { Loader2Icon } from "lucide-react"
import { Input } from "@/components/ui/input"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { DictionaryInputControl } from "@/components/workflows/studio/studio-dictionary-control"
import { StudioMultiChipControl } from "@/components/workflows/studio/studio-multi-chip-control"
import {
  CheckListInputControl,
  CodeInputControl,
  PasswordInputControl,
  RadioListInputControl,
} from "@/components/workflows/studio/studio-ui-hint-controls"
import type { UiHintKind, UiSpecMeta } from "@/lib/workflows/elsa-ui-hints"
import {
  normalizeDateInputValue,
  normalizeDropdownValue,
  resolveOptionLabel,
} from "@/lib/workflows/elsa-ui-value-codec"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

const MULTI_CHIP_KINDS = new Set<UiHintKind>([
  "multi-text",
  "outcome-picker",
  "dynamic-outcomes",
  "http-status-codes",
])

function BooleanInputControl({
  value,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  disabled?: boolean
  onChange: (nextValue: boolean) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const checked = value === true || value === "true" || value === "True"
  return (
    <div className="flex items-center justify-between rounded-lg border bg-card px-3 py-2">
      <span className="text-xs text-muted-foreground">
        {workflowT(checked ? "workflows.text.enabled_true" : "workflows.text.disabled_false")}
      </span>
      <Switch checked={checked} disabled={disabled} onCheckedChange={(n) => onChange(Boolean(n))} />
    </div>
  )
}

function DropdownSelectControl({
  value,
  options,
  placeholder,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  options: SelectOptionItem[]
  placeholder?: string
  disabled?: boolean
  onChange: (next: string) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const selected = normalizeDropdownValue(value, options)
  const hasCurrent = selected !== null && options.some((opt) => opt.value === selected)
  const displayOptions =
    selected !== null && !hasCurrent ? [{ label: selected, value: selected }, ...options] : options
  const selectedLabel = resolveOptionLabel(selected, displayOptions)

  return (
    <Select value={selected} disabled={disabled} onValueChange={(next) => onChange(next ?? "")}>
      <SelectTrigger className="w-full text-xs">
        <SelectValue placeholder={placeholder ?? workflowT("workflows.text.select_option")}>
          {selectedLabel}
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {displayOptions.length === 0 ? (
          <div className="px-2 py-1.5 text-xs text-muted-foreground">
            {workflowT("workflows.text.no_options_available", {
              defaultValue: "No options available",
            })}
          </div>
        ) : (
          displayOptions.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))
        )}
      </SelectContent>
    </Select>
  )
}

function OptionsLoadingState() {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex h-8 items-center gap-1.5 rounded-lg border bg-muted/20 px-2.5 text-xs text-muted-foreground">
      <Loader2Icon className="size-3.5 animate-spin" />
      <span>
        {workflowT("workflows.text.loading_options", { defaultValue: "Loading options..." })}
      </span>
    </div>
  )
}

function toScalarString(value: unknown): string {
  if (value === null || value === undefined) return ""
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? String(value)
    : JSON.stringify(value)
}

function ColorPickerControl({
  value,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  disabled?: boolean
  onChange: (next: string) => void
}>) {
  const textVal = toScalarString(value)
  const swatch = /^#[0-9a-f]{6}$/i.test(textVal) ? textVal : "#3b82f6"
  return (
    <div className="flex items-center gap-1.5">
      <input
        type="color"
        value={swatch}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 w-10 shrink-0 cursor-pointer rounded border bg-card p-0.5 disabled:opacity-50"
      />
      <Input
        type="text"
        value={textVal}
        disabled={disabled}
        placeholder="#3b82f6"
        onChange={(e) => onChange(e.target.value)}
        className="h-8 flex-1 font-mono text-xs"
      />
    </div>
  )
}

function NumberScalarControl({
  value,
  meta,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  meta?: UiSpecMeta
  disabled?: boolean
  onChange: (next: unknown) => void
}>) {
  const textVal = toScalarString(value)
  return (
    <Input
      type="number"
      min={meta?.min}
      max={meta?.max}
      step={meta?.step}
      value={textVal}
      placeholder={meta?.placeholder}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value !== "" ? Number(e.target.value) : e.target.value)}
      className="h-8 text-xs"
    />
  )
}

const TEXT_INPUT_TYPES: Partial<Record<UiHintKind, string>> = {
  "date-picker": "date",
  "datetime-picker": "datetime-local",
}

const MONO_PLACEHOLDERS: Partial<Record<UiHintKind, string>> = {
  timespan: "00:00:05",
  "cron-expression": "0 */5 * * *",
}

function ScalarTextOrNumberControl({
  kind,
  value,
  meta,
  disabled,
  onChange,
}: Readonly<{
  kind: UiHintKind
  value: unknown
  meta?: UiSpecMeta
  disabled?: boolean
  onChange: (next: unknown) => void
}>) {
  if (kind === "number") {
    return <NumberScalarControl value={value} meta={meta} disabled={disabled} onChange={onChange} />
  }
  const isDateKind = kind === "date-picker" || kind === "datetime-picker"
  const rawText = toScalarString(value)
  const textVal = isDateKind ? normalizeDateInputValue(value, kind) : rawText
  const fallbackPlaceholder = MONO_PLACEHOLDERS[kind]
  return (
    <Input
      type={TEXT_INPUT_TYPES[kind] ?? "text"}
      value={textVal}
      placeholder={meta?.placeholder ?? fallbackPlaceholder}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={fallbackPlaceholder ? "h-8 font-mono text-xs" : "h-8 text-xs"}
    />
  )
}

export interface StudioLiteralInputControlProps {
  uiHintKind: UiHintKind
  label?: string
  value: unknown
  options: SelectOptionItem[]
  isLoadingOptions?: boolean
  meta?: UiSpecMeta
  disabled?: boolean
  onChange: (nextValue: unknown) => void
}

function renderCheckListControl(props: StudioLiteralInputControlProps) {
  const { value, options, disabled, onChange } = props
  if (options.length > 0) {
    return (
      <CheckListInputControl
        value={value}
        options={options}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  return (
    <StudioMultiChipControl
      value={value}
      options={options}
      disabled={disabled}
      onChange={onChange}
    />
  )
}

function renderOptionControl(props: StudioLiteralInputControlProps) {
  const { uiHintKind, value, options, meta, disabled, onChange } = props
  if (uiHintKind === "drop-down") {
    return (
      <DropdownSelectControl
        value={value}
        options={options}
        placeholder={meta?.placeholder}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  if (uiHintKind === "radio-list" && options.length > 0) {
    return (
      <RadioListInputControl
        value={value}
        options={options}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  if (uiHintKind === "check-list") return renderCheckListControl(props)
  if (MULTI_CHIP_KINDS.has(uiHintKind)) {
    return (
      <StudioMultiChipControl
        value={value}
        options={options}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  return null
}

type ControlRenderer = (props: StudioLiteralInputControlProps) => React.ReactNode

const STRUCTURED_RENDERERS: Partial<Record<UiHintKind, ControlRenderer>> = {
  "code-editor": ({ label, value, meta, disabled, onChange }) => (
    <CodeInputControl
      value={value}
      label={label}
      language={meta?.codeLanguage || "javascript"}
      disabled={disabled}
      onChange={onChange}
    />
  ),
  "json-editor": ({ label, value, disabled, onChange }) => (
    <CodeInputControl
      value={value}
      label={label}
      language="json"
      disabled={disabled}
      onChange={onChange}
    />
  ),
  dictionary: ({ value, disabled, onChange }) => (
    <DictionaryInputControl value={value} disabled={disabled} onChange={onChange} />
  ),
  "multi-line": ({ value, meta, disabled, onChange }) => (
    <Textarea
      rows={meta?.rows ?? 3}
      value={toScalarString(value)}
      placeholder={meta?.placeholder}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className="text-xs"
    />
  ),
  "color-picker": ({ value, disabled, onChange }) => (
    <ColorPickerControl value={value} disabled={disabled} onChange={onChange} />
  ),
}

function renderStructuredControl(props: StudioLiteralInputControlProps) {
  const renderer = STRUCTURED_RENDERERS[props.uiHintKind]
  return renderer ? renderer(props) : null
}

export function StudioLiteralInputControl(props: Readonly<StudioLiteralInputControlProps>) {
  const { uiHintKind, value, options, isLoadingOptions, meta, disabled, onChange } = props
  if (uiHintKind === "checkbox") {
    return <BooleanInputControl value={value} disabled={disabled} onChange={onChange} />
  }
  if (uiHintKind === "password") {
    return (
      <PasswordInputControl
        value={value}
        placeholder={meta?.placeholder}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  if (isLoadingOptions && options.length === 0) {
    return <OptionsLoadingState />
  }
  return (
    renderOptionControl(props) ??
    renderStructuredControl(props) ?? (
      <ScalarTextOrNumberControl
        kind={uiHintKind}
        value={value}
        meta={meta}
        disabled={disabled}
        onChange={onChange}
      />
    )
  )
}
