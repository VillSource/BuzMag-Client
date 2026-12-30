import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon, Trash2Icon } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

type DictEntry = { key: string; value: string }

function toDictValueString(v: unknown): string {
  if (v === null || v === undefined) return ""
  return typeof v === "string" || typeof v === "number" || typeof v === "boolean"
    ? String(v)
    : JSON.stringify(v)
}

function parseDictionaryEntries(value: unknown): DictEntry[] | null {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return Object.entries(value as Record<string, unknown>).map(([k, v]) => ({
      key: k,
      value: toDictValueString(v),
    }))
  }
  if (typeof value === "string") {
    const trimmed = value.trim()
    if (!trimmed) return []
    try {
      const parsed: unknown = JSON.parse(trimmed)
      if (typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)) {
        return Object.entries(parsed as Record<string, unknown>).map(([k, v]) => ({
          key: k,
          value: toDictValueString(v),
        }))
      }
    } catch {
      return null
    }
  }
  return []
}

function entriesToObject(entries: DictEntry[]): Record<string, string> {
  const result: Record<string, string> = {}
  for (const entry of entries) {
    const key = entry.key.trim()
    if (key) result[key] = entry.value
  }
  return result
}

function DictionaryRawEditor({
  value,
  disabled,
  canSwitchBack,
  onChange,
  onSwitchBack,
}: Readonly<{
  value: unknown
  disabled?: boolean
  canSwitchBack: boolean
  onChange: (nextValue: string) => void
  onSwitchBack: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const str = value === null || value === undefined ? "" : toDictValueString(value)

  return (
    <div className="flex flex-col gap-1">
      <Textarea
        rows={4}
        value={str}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        className="font-mono text-xs"
      />
      {canSwitchBack && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 self-start px-1.5 text-[11px]"
          onClick={onSwitchBack}
        >
          {workflowT("workflows.text.switch_to_key_value_view", {
            defaultValue: "Switch to key-value view",
          })}
        </Button>
      )}
    </div>
  )
}

function DictionaryEntryRow({
  entry,
  disabled,
  onChange,
  onRemove,
}: Readonly<{
  entry: DictEntry
  disabled?: boolean
  onChange: (patch: Partial<DictEntry>) => void
  onRemove: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex items-center gap-1">
      <Input
        value={entry.key}
        placeholder={workflowT("workflows.text.key", { defaultValue: "Key" })}
        disabled={disabled}
        onChange={(e) => onChange({ key: e.target.value })}
        className="h-7 flex-1 font-mono text-xs"
      />
      <Input
        value={entry.value}
        placeholder={workflowT("workflows.text.value", { defaultValue: "Value" })}
        disabled={disabled}
        onChange={(e) => onChange({ value: e.target.value })}
        className="h-7 flex-1 text-xs"
      />
      {!disabled && (
        <Button type="button" variant="ghost" size="icon-xs" onClick={onRemove}>
          <Trash2Icon className="size-3 text-destructive" />
        </Button>
      )}
    </div>
  )
}

export function DictionaryInputControl({
  value,
  disabled,
  onChange,
}: Readonly<{
  value: unknown
  disabled?: boolean
  onChange: (nextValue: Record<string, string> | string) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const parsed = parseDictionaryEntries(value)
  const [rawMode, setRawMode] = React.useState(parsed === null)
  const entries = parsed ?? []

  if (rawMode || parsed === null) {
    return (
      <DictionaryRawEditor
        value={value}
        disabled={disabled}
        canSwitchBack={parsed !== null}
        onChange={onChange}
        onSwitchBack={() => setRawMode(false)}
      />
    )
  }

  const updateRow = (index: number, patch: Partial<DictEntry>) => {
    const next = entries.map((row, idx) => (idx === index ? { ...row, ...patch } : row))
    onChange(entriesToObject(next))
  }

  return (
    <div className="flex flex-col gap-1.5">
      {entries.map((entry, idx) => (
        <DictionaryEntryRow
          key={`dict-${idx + 1}`}
          entry={entry}
          disabled={disabled}
          onChange={(patch) => updateRow(idx, patch)}
          onRemove={() => onChange(entriesToObject(entries.filter((_, i) => i !== idx)))}
        />
      ))}
      <div className="flex items-center justify-between gap-2">
        {!disabled && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-6 text-[11px]"
            onClick={() =>
              onChange(
                entriesToObject([...entries, { key: `key${entries.length + 1}`, value: "" }])
              )
            }
          >
            <PlusIcon className="size-3" />
            {workflowT("workflows.text.add_entry", { defaultValue: "Add Entry" })}
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 px-1.5 text-[11px] text-muted-foreground"
          onClick={() => setRawMode(true)}
        >
          {workflowT("workflows.text.raw_json", { defaultValue: "Raw JSON" })}
        </Button>
      </div>
    </div>
  )
}
