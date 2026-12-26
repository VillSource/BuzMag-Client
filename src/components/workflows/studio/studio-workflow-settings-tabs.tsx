import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Textarea } from "@/components/ui/textarea"
import { WorkflowLabelPill } from "@/components/workflows/shared/workflow-status-badges"
import {
  useDefinitionLabelsQuery,
  useWorkflowLabelMutations,
  useWorkflowLabelsQuery,
} from "@/hooks/use-workflow-labels"
import type { SelectOptionItem } from "@/lib/workflows/workflow-types"

export {
  StudioWorkflowJsonTab,
  StudioWorkflowVersionsTab,
} from "@/components/workflows/studio/studio-workflow-json-tab"

function StrategySelectField({
  label,
  placeholder,
  value,
  options,
  disabled,
  onChange,
}: Readonly<{
  label: string
  placeholder: string
  value?: string | null
  options: SelectOptionItem[]
  disabled?: boolean
  onChange: (next: string | null) => void
}>) {
  if (options.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs">{label}</Label>
      <Select value={value || null} disabled={disabled} onValueChange={onChange}>
        <SelectTrigger className="w-full text-xs">
          <SelectValue placeholder={placeholder} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.label}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  )
}

function WorkflowLabelAssignField({
  targetId,
  readOnly,
}: Readonly<{
  targetId: string | null
  readOnly?: boolean
}>) {
  const { labels } = useWorkflowLabelsQuery()
  const { labelIds } = useDefinitionLabelsQuery(targetId)
  const { assignDefinitionLabels, isAssigningLabels } =
    useWorkflowLabelMutations()

  if (labels.length === 0) return null

  const toggleLabel = (labelId: string) => {
    if (!targetId) return
    const next = labelIds.includes(labelId)
      ? labelIds.filter((id) => id !== labelId)
      : [...labelIds, labelId]
    void assignDefinitionLabels(targetId, next)
  }

  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs">Classification Labels</Label>
      <div className="flex flex-wrap gap-1.5">
        {labels.map((lbl) => {
          const active = labelIds.includes(lbl.id)
          return (
            <button
              key={lbl.id}
              type="button"
              disabled={readOnly || isAssigningLabels}
              onClick={() => toggleLabel(lbl.id)}
              className={`max-w-full rounded-full transition-opacity ${
                active
                  ? "ring-2 ring-primary/40"
                  : "opacity-55 hover:opacity-100"
              }`}
            >
              <WorkflowLabelPill label={lbl} />
            </button>
          )
        })}
      </div>
    </div>
  )
}

function toOptionalString(val: unknown): string | null {
  return typeof val === "string" && val ? val : null
}

export function StudioWorkflowPropertiesTab({
  model,
  activationStrategies,
  incidentStrategies,
  readOnly,
  onUpdateMeta,
}: Readonly<{
  model: LinkedWorkflowDefinitionModel
  activationStrategies: SelectOptionItem[]
  incidentStrategies: SelectOptionItem[]
  readOnly?: boolean
  onUpdateMeta: (patch: Partial<LinkedWorkflowDefinitionModel>) => void
}>) {
  const usable = Boolean(
    model.usableAsActivity ?? model.options?.usableAsActivity
  )

  return (
    <div className="flex flex-col gap-3.5 p-3.5">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Workflow Name</Label>
        <Input
          value={model.name ?? ""}
          disabled={readOnly}
          onChange={(e) => onUpdateMeta({ name: e.target.value })}
          className="h-8 text-xs"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">Description</Label>
        <Textarea
          rows={3}
          value={model.description ?? ""}
          disabled={readOnly}
          placeholder="Describe what this workflow automates..."
          onChange={(e) => onUpdateMeta({ description: e.target.value })}
          className="text-xs"
        />
      </div>

      <WorkflowLabelAssignField
        targetId={model.id ?? model.definitionId ?? null}
        readOnly={readOnly}
      />

      <StrategySelectField
        label="Activation Strategy"
        placeholder="Default activation strategy"
        value={toOptionalString(model.options?.activationStrategyType)}
        options={activationStrategies}
        disabled={readOnly}
        onChange={(val) =>
          onUpdateMeta({
            options: { ...model.options, activationStrategyType: val },
          })
        }
      />

      <StrategySelectField
        label="Incident Strategy"
        placeholder="Default incident handling"
        value={toOptionalString(model.options?.incidentStrategyType)}
        options={incidentStrategies}
        disabled={readOnly}
        onChange={(val) =>
          onUpdateMeta({
            options: { ...model.options, incidentStrategyType: val },
          })
        }
      />

      <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 p-3">
        <div className="min-w-0 flex-1">
          <div className="text-xs font-semibold">Usable as Activity</div>
          <p className="text-[11px] text-muted-foreground">
            Expose this workflow inside the Studio Activity Toolbox.
          </p>
        </div>
        <Switch
          className="shrink-0"
          checked={usable}
          disabled={readOnly}
          onCheckedChange={(checked) =>
            onUpdateMeta({
              usableAsActivity: Boolean(checked),
              options: { ...model.options, usableAsActivity: Boolean(checked) },
            })
          }
        />
      </div>
    </div>
  )
}
