import * as React from "react"
import { PlusIcon, Trash2Icon } from "lucide-react"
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
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

function AddVariableFormCard({
  typeOptions,
  nextIndex,
  onAdd,
}: {
  typeOptions: SelectOptionItem[]
  nextIndex: number
  onAdd: (created: VariableDefinition) => void
}) {
  const [newName, setNewName] = React.useState("")
  const [newType, setNewType] = React.useState("String")
  const [newDefault, setNewDefault] = React.useState("")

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
      storageDriverTypeName: null,
    })
    setNewName("")
    setNewDefault("")
  }

  return (
    <div className="flex flex-col gap-2.5 rounded-xl border bg-muted/20 p-3">
      <Label className="text-xs font-semibold">Add Workflow Variable</Label>
      <Input
        value={newName}
        placeholder="Variable name (e.g. ApprovalStatus)"
        onChange={(e) => setNewName(e.target.value)}
        className="h-8 text-xs"
      />
      <div className="grid grid-cols-2 gap-2">
        <Select value={newType} onValueChange={(v) => setNewType(v ?? "String")}>
          <SelectTrigger className="w-full text-xs">
            <SelectValue />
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
          placeholder="Default value"
          onChange={(e) => setNewDefault(e.target.value)}
          className="h-8 text-xs"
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
        Add Variable
      </Button>
    </div>
  )
}

export interface StudioWorkflowVariablesTabProps {
  variables: VariableDefinition[]
  typeOptions: SelectOptionItem[]
  readOnly?: boolean
  onChangeVariables: (next: VariableDefinition[]) => void
}

export function StudioWorkflowVariablesTab({
  variables,
  typeOptions,
  readOnly,
  onChangeVariables,
}: StudioWorkflowVariablesTabProps) {
  return (
    <div className="flex flex-col gap-3 p-3.5">
      {!readOnly && (
        <AddVariableFormCard
          typeOptions={typeOptions}
          nextIndex={variables.length + 1}
          onAdd={(created) => onChangeVariables([...variables, created])}
        />
      )}

      {variables.length === 0 && (
        <p className="py-6 text-center text-xs text-muted-foreground">
          No workflow variables defined yet. Variables let activities share data
          across execution steps.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {variables.map((variable, idx) => (
          <div
            key={variable.id ?? variable.name}
            className="flex items-center justify-between gap-2 rounded-xl border bg-card p-2.5"
          >
            <div className="min-w-0 flex-1">
              <div className="flex min-w-0 items-center gap-1.5">
                <span className="min-w-0 truncate text-xs font-semibold">
                  {variable.name}
                </span>
                <span className="max-w-[110px] shrink-0 truncate rounded bg-muted px-1.5 py-0.2 font-mono text-[10px] text-muted-foreground">
                  {variable.typeName || "Object"}
                </span>
              </div>
              {variable.value !== undefined && variable.value !== "" && (
                <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground">
                  default: {String(variable.value)}
                </p>
              )}
            </div>
            {!readOnly && (
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                className="shrink-0"
                onClick={() =>
                  onChangeVariables(variables.filter((_, i) => i !== idx))
                }
              >
                <Trash2Icon className="size-3.5 text-destructive" />
              </Button>
            )}
          </div>
        ))}
      </div>
    </div>
  )
}
