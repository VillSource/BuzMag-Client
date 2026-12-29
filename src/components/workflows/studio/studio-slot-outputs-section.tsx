import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { PlusIcon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { StudioOutputBindingPicker } from "@/components/workflows/studio/studio-binding-picker"
import { StorageDriverSelect } from "@/components/workflows/studio/studio-storage-driver-select"
import {
  formatClrTypeShortName,
  readActivityOutputBinding,
  writeActivityOutputBinding,
} from "@/lib/workflows/elsa-expression-codec"
import type { ElsaActivityJson, SelectOptionItem } from "@/lib/workflows/workflow-types"

function QuickVariableCreator({
  defaultName,
  typeName,
  storageDriverOptions,
  onCreate,
  onCancel,
}: Readonly<{
  defaultName: string
  typeName: string
  storageDriverOptions?: SelectOptionItem[]
  onCreate: (name: string, typeName: string, storageDriverTypeName?: string | null) => void
  onCancel: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [name, setName] = React.useState(defaultName)
  const [storage, setStorage] = React.useState("")
  const defaultStorage = storageDriverOptions?.[0]?.value ?? ""
  const resolvedStorage = storage || defaultStorage
  const submit = () => {
    const trimmed = name.trim()
    if (!trimmed) return
    onCreate(trimmed, typeName, resolvedStorage || null)
  }

  return (
    <div className="flex flex-col gap-1.5 pt-0.5">
      <div className="flex items-center gap-1.5">
        <Input
          autoFocus
          value={name}
          placeholder={workflowT("workflows.text.variable_name", {
            defaultValue: "Variable name...",
          })}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault()
              submit()
            }
            if (e.key === "Escape") onCancel()
          }}
          className="h-7 flex-1 text-xs"
        />
        <Button
          type="button"
          size="sm"
          className="h-7 px-2 text-xs"
          disabled={!name.trim()}
          onClick={submit}
        >
          {workflowT("workflows.text.save", { defaultValue: "Save" })}
        </Button>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-7 px-2 text-xs"
          onClick={onCancel}
        >
          {workflowT("workflows.text.cancel", { defaultValue: "Cancel" })}
        </Button>
      </div>
      {storageDriverOptions && storageDriverOptions.length > 0 && (
        <StorageDriverSelect
          value={resolvedStorage}
          options={storageDriverOptions}
          triggerClassName="h-7 w-full text-[11px]"
          showSelectedDescription
          onChange={(v) => setStorage(v || defaultStorage)}
        />
      )}
    </div>
  )
}

function buildSuggestedVarName(activity: ElsaActivityJson, outName: string): string {
  const rawBase =
    typeof activity.eventName === "string" ? activity.eventName : activity.name || outName
  const cleaned = rawBase.replace(/\W/g, "")
  return cleaned ? `${cleaned}Input` : "EventInput"
}

export interface StudioSlotOutputsSectionProps {
  activity: ElsaActivityJson
  descriptor?: ActivityDescriptor
  variables: VariableDefinition[]
  workflowOutputs: OutputDefinition[]
  storageDriverOptions?: SelectOptionItem[]
  readOnly?: boolean
  onChangeActivity: (next: ElsaActivityJson) => void
  onCreateVariable?: (
    name: string,
    typeName: string,
    storageDriverTypeName?: string | null
  ) => string | null
}

export function StudioSlotOutputsSection(props: Readonly<StudioSlotOutputsSectionProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { activity, descriptor, variables, workflowOutputs, readOnly } = props
  const [creatingFor, setCreatingFor] = React.useState<string | null>(null)
  const outputs = (descriptor?.outputs ?? []).filter(
    (out) => out.isBrowsable !== false && Boolean(out.name)
  )
  if (outputs.length === 0) return null

  const isEventActivity = /Event/i.test(activity.type)

  return (
    <div className="flex flex-col gap-2 border-t pt-2">
      <span className="text-[11px] font-semibold text-muted-foreground">
        {workflowT(
          isEventActivity ? "workflows.text.event_outputs" : "workflows.text.outputs_save"
        )}
      </span>
      {outputs.map((out) => {
        const outName = out.name ?? "Result"
        const boundId = readActivityOutputBinding(activity, outName)
        const shortType = formatClrTypeShortName(out.typeName)
        const showEventHint = isEventActivity && outName === "Result"

        return (
          <div key={outName} className="flex flex-col gap-1.5 rounded-lg border bg-muted/20 p-2">
            <div className="flex items-center justify-between gap-2">
              <Label className="min-w-0 truncate text-xs font-medium">
                {out.displayName || outName}
              </Label>
              <span className="max-w-[96px] shrink-0 truncate rounded bg-muted px-1 font-mono text-[10px] text-muted-foreground">
                {shortType}
              </span>
            </div>
            {showEventHint && (
              <p className="text-[10px] leading-snug text-muted-foreground">
                {workflowT(
                  "workflows.text.captures_incoming_event_input_payload_into_a_variable_for_downstream_a",
                  {
                    defaultValue:
                      "Captures incoming event input payload into a variable for downstream actions.",
                  }
                )}
              </p>
            )}
            <StudioOutputBindingPicker
              boundId={boundId}
              variables={variables}
              workflowOutputs={workflowOutputs}
              disabled={readOnly}
              onSelect={(targetId) =>
                props.onChangeActivity(
                  writeActivityOutputBinding(activity, outName, targetId, shortType)
                )
              }
            />
            {!readOnly && props.onCreateVariable && creatingFor !== outName && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-6 self-start px-1.5 text-[11px] text-primary"
                onClick={() => setCreatingFor(outName)}
              >
                <PlusIcon className="size-3" />
                {workflowT("workflows.text.new_variable_bind", {
                  defaultValue: "New Variable & Bind",
                })}
              </Button>
            )}
            {creatingFor === outName && props.onCreateVariable && (
              <QuickVariableCreator
                defaultName={buildSuggestedVarName(activity, outName)}
                typeName={shortType}
                storageDriverOptions={props.storageDriverOptions}
                onCancel={() => setCreatingFor(null)}
                onCreate={(varName, typeName, storageDriverTypeName) => {
                  const newId = props.onCreateVariable?.(varName, typeName, storageDriverTypeName)
                  if (newId) {
                    props.onChangeActivity(
                      writeActivityOutputBinding(activity, outName, newId, shortType)
                    )
                  }
                  setCreatingFor(null)
                }}
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
