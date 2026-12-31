import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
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
import type { UiHintKind, UiSpecMeta } from "@/lib/workflows/elsa-ui-hints"
import {
  normalizeDateInputValue,
  normalizeDropdownValue,
  resolveOptionLabel,
} from "@/lib/workflows/elsa-ui-value-codec"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

function toScalarString(value: unknown): string {
  if (value === null || value === undefined) return ""
  return typeof value === "string" || typeof value === "number" || typeof value === "boolean"
    ? String(value)
    : JSON.stringify(value)
}

export function BooleanInputControl({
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

export function DropdownSelectControl({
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
      <SelectContent className="studio-inspector-options">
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

export function OptionsLoadingState() {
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

export function ColorPickerControl({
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

export function MultiLineTextControl({
  value,
  meta,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  meta?: UiSpecMeta
  disabled?: boolean
  onChange: (next: string) => void
}>) {
  return (
    <Textarea
      rows={meta?.rows ?? 3}
      value={toScalarString(value)}
      placeholder={meta?.placeholder}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className="text-xs"
    />
  )
}

export function ScalarTextOrNumberControl({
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
