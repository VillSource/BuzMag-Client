import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { DatabaseIcon, PlusIcon, Trash2Icon } from "lucide-react"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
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
import {
  StorageDriverSelect,
  resolveStorageLabel,
} from "@/components/workflows/studio/studio-storage-driver-select"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

function AddVariableFormCard({
  typeOptions,
  storageDriverOptions,
  nextIndex,
  onAdd,
}: Readonly<{
  typeOptions: SelectOptionItem[]
  storageDriverOptions: SelectOptionItem[]
  nextIndex: number
  onAdd: (created: VariableDefinition) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const [newName, setNewName] = React.useState("")
  const [newType, setNewType] = React.useState("String")
  const [newDefault, setNewDefault] = React.useState("")
  const [newStorage, setNewStorage] = React.useState("")

  const defaultStorage = storageDriverOptions[0]?.value ?? ""
  const resolvedStorage = newStorage || defaultStorage

  const handleAdd = () => {
    const trimmed = newName.trim()
    if (!trimmed) return
    const cleanKey = trimmed.replace(/[^a-zA-Z0-9]/g, "")
    onAdd({
      id: `Var_${cleanKey}_${nextIndex}`,
      name: trimmed,
      typeName: newType,
      isArray: false,
      value: newDefault || null,
      storageDriverTypeName: resolvedStorage || null,
    })
    setNewName("")
    setNewDefault("")
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border bg-muted/20 p-3">
      <Label className="text-xs font-semibold">
        {workflowT("workflows.text.add_workflow_variable", {
          defaultValue: "Add Workflow Variable",
        })}
      </Label>
      <Input
        value={newName}
        placeholder={_resumeT("workflows.text.resume_4db8e3ef91", {
          defaultValue: "Variable name (e.g. ApprovalStatus)",
        })}
        onChange={(e) => setNewName(e.target.value)}
        className="h-8 text-xs"
      />
      <div className="grid grid-cols-2 gap-2">
        <Select value={newType} onValueChange={(v) => setNewType(v ?? "String")}>
          <SelectTrigger className="w-full text-xs">
            <SelectValue>
              {typeOptions.find((opt) => opt.value === newType)?.label ?? newType}
            </SelectValue>
          </SelectTrigger>
          <SelectContent>
            {typeOptions.map((opt) => (
              <SelectItem key={opt.value} value={opt.value}>
                {opt.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Input
          value={newDefault}
          placeholder={_resumeT("workflows.text.resume_bdffe654f8", {
            defaultValue: "Default value",
          })}
          onChange={(e) => setNewDefault(e.target.value)}
          className="h-8 text-xs"
        />
      </div>
      <div className="flex flex-col gap-1">
        <Label className="text-[11px] text-muted-foreground">
          {workflowT("workflows.text.storage", { defaultValue: "Storage" })}
        </Label>
        <StorageDriverSelect
          value={resolvedStorage}
          options={storageDriverOptions}
          placeholder={_resumeT("workflows.text.resume_2010b208f2", {
            defaultValue: "Select storage driver",
          })}
          showSelectedDescription
          onChange={(v) => setNewStorage(v || defaultStorage)}
        />
      </div>
      <Button
        type="button"
        variant="secondary"
        size="sm"
        disabled={!newName.trim()}
        onClick={handleAdd}
      >
        <PlusIcon className="size-3.5" />
        {_resumeT("workflows.text.resume_4c2707bc32", { defaultValue: "Add Variable" })}
      </Button>
    </div>
  )
}

function VariableRowCard({
  variable,
  storageDriverOptions,
  readOnly,
  onChangeStorage,
  onRemove,
}: Readonly<{
  variable: VariableDefinition
  storageDriverOptions: SelectOptionItem[]
  readOnly?: boolean
  onChangeStorage: (storageDriverTypeName: string | null) => void
  onRemove: () => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const storageValue = variable.storageDriverTypeName || storageDriverOptions[0]?.value || ""

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-card p-2.5">
      <div className="flex items-center justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex min-w-0 items-center gap-1.5">
            <span className="min-w-0 truncate text-xs font-semibold">{variable.name}</span>
            <span className="max-w-[110px] shrink-0 truncate rounded bg-muted px-1.5 py-0.2 font-mono text-[10px] text-muted-foreground">
              {variable.typeName || "Object"}
            </span>
          </div>
          {variable.value !== undefined && variable.value !== null && variable.value !== "" && (
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
              {_resumeT("workflows.text.resume_71b822126e", { defaultValue: "default:" })}{" "}
              {String(variable.value)}
            </p>
          )}
        </div>
        {!readOnly && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="shrink-0"
            onClick={onRemove}
          >
            <Trash2Icon className="size-3.5 text-destructive" />
          </Button>
        )}
      </div>
      <div className="flex items-center gap-1.5">
        <DatabaseIcon className="size-3 shrink-0 text-muted-foreground" />
        {readOnly ? (
          <span className="truncate text-[11px] text-muted-foreground">
            {resolveStorageLabel(variable.storageDriverTypeName, storageDriverOptions)}
          </span>
        ) : (
          <StorageDriverSelect
            value={storageValue}
            options={storageDriverOptions}
            triggerClassName="h-7 w-full text-[11px]"
            onChange={(v) => onChangeStorage(v || null)}
          />
        )}
      </div>
    </div>
  )
}

export interface StudioWorkflowVariablesTabProps {
  variables: VariableDefinition[]
  typeOptions: SelectOptionItem[]
  storageDriverOptions: SelectOptionItem[]
  readOnly?: boolean
  onChangeVariables: (next: VariableDefinition[]) => void
}

export function StudioWorkflowVariablesTab({
  variables,
  typeOptions,
  storageDriverOptions,
  readOnly,
  onChangeVariables,
}: Readonly<StudioWorkflowVariablesTabProps>) {
  return (
    <div className="flex flex-col gap-3 p-3.5">
      {!readOnly && (
        <AddVariableFormCard
          typeOptions={typeOptions}
          storageDriverOptions={storageDriverOptions}
          nextIndex={variables.length + 1}
          onAdd={(created) => onChangeVariables([...variables, created])}
        />
      )}

      {variables.length === 0 && (
        <p className="py-6 text-center text-xs text-muted-foreground">
          No workflow variables defined yet. Variables let activities share data across execution
          steps.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {variables.map((variable, idx) => (
          <VariableRowCard
            key={variable.id ?? variable.name}
            variable={variable}
            storageDriverOptions={storageDriverOptions}
            readOnly={readOnly}
            onChangeStorage={(storageDriverTypeName) =>
              onChangeVariables(
                variables.map((item, i) => (i === idx ? { ...item, storageDriverTypeName } : item))
              )
            }
            onRemove={() => onChangeVariables(variables.filter((_, i) => i !== idx))}
          />
        ))}
      </div>
    </div>
  )
}
