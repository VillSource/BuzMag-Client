import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ArrowDownToLineIcon, ArrowUpFromLineIcon, PlusIcon, Trash2Icon } from "lucide-react"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

type IoItem = {
  name?: string
  displayName?: string | null
  type?: unknown
  description?: string | null
}

function IoAddForm({
  label,
  typeOptions,
  onAdd,
}: Readonly<{
  label: string
  typeOptions: SelectOptionItem[]
  onAdd: (name: string, type: string) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const [name, setName] = React.useState("")
  const [selectedType, setSelectedType] = React.useState(typeOptions[0]?.value || "String")

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    const trimmed = name.trim()
    if (!trimmed) return
    onAdd(trimmed, selectedType || "String")
    setName("")
  }

  const options =
    typeOptions.length > 0
      ? typeOptions
      : [{ label: _resumeT("workflowsUi.studio.types.string"), value: "String" }]

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-1.5 pt-1">
      <Label className="text-[11px] text-muted-foreground">{label}</Label>
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-1.5">
        <Input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder={_resumeT("workflows.text.resume_bff9d5bfcb", {
            defaultValue: "Name (e.g. OrderId)",
          })}
          className="col-span-2 h-7 min-w-0 text-xs"
        />
        <Select value={selectedType} onValueChange={(v) => setSelectedType(v || "String")}>
          <SelectTrigger size="sm" className="w-full text-[11px]">
            <SelectValue>
              {options.find((opt) => opt.value === selectedType)?.label ?? selectedType}
            </SelectValue>
          </SelectTrigger>
          <SelectContent align="end" className="studio-inspector-options">
            {options.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button
          type="submit"
          variant="outline"
          size="icon-sm"
          className="size-7 shrink-0"
          disabled={!name.trim()}
        >
          <PlusIcon className="size-3.5" />
        </Button>
      </div>
    </form>
  )
}

function IoSection<T extends IoItem>({
  title,
  addLabel,
  icon,
  items,
  typeOptions,
  readOnly,
  onAdd,
  onRemove,
}: Readonly<{
  title: string
  addLabel: string
  icon: React.ReactNode
  items: T[]
  typeOptions: SelectOptionItem[]
  readOnly?: boolean
  onAdd: (name: string, type: string) => void
  onRemove: (name: string) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  return (
    <div className="flex flex-col gap-2.5 rounded-xl border bg-muted/15 p-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-semibold">
          {icon}
          <span>{title}</span>
        </div>
        <Badge variant="secondary" className="font-mono text-[10px]">
          {items.length}
        </Badge>
      </div>

      {items.length === 0 && (
        <p className="text-[11px] text-muted-foreground">
          {_resumeT("workflows.text.resume_816c52fd2b", { defaultValue: "No" })}{" "}
          {title.toLowerCase()}{" "}
          {_resumeT("workflows.text.resume_bd46b29105", { defaultValue: "defined yet." })}
        </p>
      )}

      {items.map((item) => (
        <div
          key={item.name || item.displayName || "item"}
          className="flex items-center justify-between gap-2 rounded-lg border bg-card px-2.5 py-1.5"
        >
          <div className="min-w-0 flex-1">
            <div className="text-xs font-medium wrap-anywhere">{item.displayName || item.name}</div>
            <div className="font-mono text-[10px] text-muted-foreground wrap-anywhere">
              {item.name} · {typeof item.type === "string" && item.type ? item.type : "Object"}
            </div>
          </div>
          {!readOnly && (
            <Button
              type="button"
              variant="ghost"
              size="icon-xs"
              className="shrink-0"
              onClick={() => onRemove(item.name || "")}
            >
              <Trash2Icon className="size-3.5 text-destructive" />
            </Button>
          )}
        </div>
      ))}

      {!readOnly && <IoAddForm label={addLabel} typeOptions={typeOptions} onAdd={onAdd} />}
    </div>
  )
}

export function StudioWorkflowIoTab({
  inputs,
  outputs,
  typeOptions,
  readOnly,
  onChangeInputs,
  onChangeOutputs,
}: Readonly<{
  inputs: InputDefinition[]
  outputs: OutputDefinition[]
  typeOptions: SelectOptionItem[]
  readOnly?: boolean
  onChangeInputs: (next: InputDefinition[]) => void
  onChangeOutputs: (next: OutputDefinition[]) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-col gap-3 p-3.5">
      <IoSection
        title={workflowT("workflows.text.inputs", { defaultValue: "Inputs" })}
        addLabel={workflowT("workflowsUi.studio.io.addInput")}
        icon={<ArrowDownToLineIcon className="size-3.5 text-sky-500" />}
        items={inputs}
        typeOptions={typeOptions}
        readOnly={readOnly}
        onAdd={(name, type) =>
          onChangeInputs([...inputs, { name, displayName: name, type, category: "Primitives" }])
        }
        onRemove={(name) => onChangeInputs(inputs.filter((item) => item.name !== name))}
      />

      <IoSection
        title={workflowT("workflows.text.outputs", { defaultValue: "Outputs" })}
        addLabel={workflowT("workflowsUi.studio.io.addOutput")}
        icon={<ArrowUpFromLineIcon className="size-3.5 text-emerald-500" />}
        items={outputs}
        typeOptions={typeOptions}
        readOnly={readOnly}
        onAdd={(name, type) =>
          onChangeOutputs([...outputs, { name, displayName: name, type, category: "Primitives" }])
        }
        onRemove={(name) => onChangeOutputs(outputs.filter((item) => item.name !== name))}
      />
    </div>
  )
}
