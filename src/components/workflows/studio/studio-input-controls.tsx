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
import { StudioMultiChipControl } from "@/components/workflows/studio/studio-multi-chip-control"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

const MULTI_CHIP_HINTS = new Set([
  "check-list",
  "checklist",
  "multi-text",
  "multitext",
  "outcome-picker",
])

const TEXTAREA_HINTS = new Set([
  "multiline",
  "code-editor",
  "json-editor",
  "dictionary",
])

const SELECT_HINTS = new Set(["dropdown", "radiolist"])
const NUMERIC_TYPE_RE = /^(Int16|Int32|Int64|Double|Single|Decimal|Number)$/i

function BooleanInputControl({
  value,
  disabled,
  onChange,
}: {
  value: unknown
  disabled?: boolean
  onChange: (nextValue: boolean) => void
}) {
  const checked = value === true || value === "true" || value === "True"
  return (
    <div className="flex items-center justify-between rounded-lg border bg-card px-3 py-2">
      <span className="text-xs text-muted-foreground">
        {checked ? "Enabled (true)" : "Disabled (false)"}
      </span>
      <Switch
        checked={checked}
        disabled={disabled}
        onCheckedChange={(next) => onChange(Boolean(next))}
      />
    </div>
  )
}

function DropdownSelectControl({
  value,
  options,
  disabled,
  onChange,
}: {
  value: unknown
  options: SelectOptionItem[]
  disabled?: boolean
  onChange: (nextValue: string) => void
}) {
  const selected = typeof value === "string" && value ? value : null
  return (
    <Select
      value={selected}
      disabled={disabled}
      onValueChange={(next) => onChange(next ?? "")}
    >
      <SelectTrigger className="w-full text-xs">
        <SelectValue placeholder="Select option..." />
      </SelectTrigger>
      <SelectContent>
        {options.map((opt) => (
          <SelectItem key={opt.value} value={opt.value}>
            {opt.label}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

function TextareaInputControl({
  hint,
  value,
  disabled,
  onChange,
}: {
  hint: string
  value: unknown
  disabled?: boolean
  onChange: (nextValue: string) => void
}) {
  const str =
    typeof value === "object" && value !== null
      ? JSON.stringify(value, null, 2)
      : String(value ?? "")
  const isPlain = hint === "multiline"
  return (
    <Textarea
      rows={isPlain ? 3 : 4}
      value={str}
      disabled={disabled}
      onChange={(e) => onChange(e.target.value)}
      className={isPlain ? "text-xs" : "font-mono text-xs"}
    />
  )
}

function ScalarTextControl({
  typeName,
  value,
  disabled,
  onChange,
}: {
  typeName: string
  value: unknown
  disabled?: boolean
  onChange: (nextValue: unknown) => void
}) {
  const isNumeric = NUMERIC_TYPE_RE.test(typeName)
  const textVal = value === null || value === undefined ? "" : String(value)
  return (
    <Input
      type={isNumeric ? "number" : "text"}
      value={textVal}
      disabled={disabled}
      onChange={(e) => {
        const raw = e.target.value
        onChange(isNumeric && raw !== "" ? Number(raw) : raw)
      }}
      className="h-8 text-xs"
    />
  )
}

export interface StudioLiteralInputControlProps {
  uiHint: string
  typeName: string
  value: unknown
  options: SelectOptionItem[]
  disabled?: boolean
  onChange: (nextValue: unknown) => void
}

export function StudioLiteralInputControl({
  uiHint,
  typeName,
  value,
  options,
  disabled,
  onChange,
}: StudioLiteralInputControlProps) {
  const hint = uiHint.toLowerCase()
  if (hint === "checkbox" || typeName === "Boolean") {
    return (
      <BooleanInputControl
        value={value}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  if (SELECT_HINTS.has(hint) && options.length > 0) {
    return (
      <DropdownSelectControl
        value={value}
        options={options}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  if (MULTI_CHIP_HINTS.has(hint)) {
    return (
      <StudioMultiChipControl
        value={value}
        options={options}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  if (TEXTAREA_HINTS.has(hint)) {
    return (
      <TextareaInputControl
        hint={hint}
        value={value}
        disabled={disabled}
        onChange={onChange}
      />
    )
  }
  return (
    <ScalarTextControl
      typeName={typeName}
      value={value}
      disabled={disabled}
      onChange={onChange}
    />
  )
}
