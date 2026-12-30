import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { ZapIcon } from "lucide-react"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { StudioOutputBindingPicker } from "@/components/workflows/studio/studio-binding-picker"
import {
  formatClrTypeShortName,
  readActivityOutputBinding,
  writeActivityOutputBinding,
} from "@/lib/workflows/elsa-expression-codec"
import type { ElsaActivityJson, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

export function NodeOutputsTab({
  node,
  variables,
  workflowOutputs,
  readOnly,
  onUpdateActivity,
}: Readonly<{
  node: ElsaCanvasNode
  variables: VariableDefinition[]
  workflowOutputs: OutputDefinition[]
  readOnly?: boolean
  onUpdateActivity: (updater: (prev: ElsaActivityJson) => ElsaActivityJson) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const outputs = (node.data.descriptor?.outputs ?? []).filter(
    (o) => o.isBrowsable !== false && Boolean(o.name)
  )
  if (outputs.length === 0) {
    return (
      <p className="py-6 text-center text-xs text-muted-foreground">
        {workflowT("workflows.text.this_activity_does_not_expose_configurable_output_bindings", {
          defaultValue: "This activity does not expose configurable output bindings.",
        })}
      </p>
    )
  }

  return (
    <div className="flex flex-col gap-2.5">
      {outputs.map((out) => {
        const outName = out.name ?? "Result"
        const boundId = readActivityOutputBinding(node.data.activity, outName)
        const shortType = formatClrTypeShortName(out.typeName)
        return (
          <div key={outName} className="flex flex-col gap-1.5 rounded-xl border bg-muted/15 p-2.5">
            <div className="flex items-center justify-between gap-2">
              <Label className="min-w-0 truncate text-xs font-semibold">
                {out.displayName || outName}
              </Label>
              <span className="max-w-[100px] shrink-0 truncate rounded bg-muted px-1 font-mono text-[10px] text-muted-foreground">
                {shortType}
              </span>
            </div>
            <StudioOutputBindingPicker
              boundId={boundId}
              variables={variables}
              workflowOutputs={workflowOutputs}
              disabled={readOnly}
              onSelect={(targetId) =>
                onUpdateActivity((prev) =>
                  writeActivityOutputBinding(prev, outName, targetId, shortType)
                )
              }
            />
          </div>
        )
      })}
    </div>
  )
}

export function NodeCommonTab({
  activity,
  fallbackName,
  readOnly,
  onUpdateActivity,
}: Readonly<{
  activity: ElsaActivityJson
  fallbackName: string
  readOnly?: boolean
  onUpdateActivity: (updater: (prev: ElsaActivityJson) => ElsaActivityJson) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const canStart = Boolean(activity.customProperties?.canStartWorkflow)

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.display_name", { defaultValue: "Display Name" })}
        </Label>
        <Input
          value={activity.name ?? ""}
          disabled={readOnly}
          placeholder={fallbackName}
          onChange={(e) => onUpdateActivity((prev) => ({ ...prev, name: e.target.value }))}
          className="h-8 text-xs"
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.activity_id", { defaultValue: "Activity ID" })}
        </Label>
        <Input value={activity.id} disabled className="h-8 font-mono text-xs" />
      </div>
      <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 p-3">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <ZapIcon className="size-3.5 shrink-0 text-emerald-500" />
            {workflowT("workflows.text.can_start_workflow", { defaultValue: "Can Start Workflow" })}
          </div>
          <p className="mt-0.5 text-[11px] text-muted-foreground">
            {workflowT(
              "workflows.text.allow_incoming_events_on_this_trigger_to_instantiate_a_new_run",
              { defaultValue: "Allow incoming events on this trigger to instantiate a new run." }
            )}
          </p>
        </div>
        <Switch
          className="shrink-0"
          checked={canStart}
          disabled={readOnly}
          onCheckedChange={(checked) =>
            onUpdateActivity((prev) => ({
              ...prev,
              customProperties: {
                ...prev.customProperties,
                canStartWorkflow: Boolean(checked),
              },
            }))
          }
        />
      </div>
    </div>
  )
}
