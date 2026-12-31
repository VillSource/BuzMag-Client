import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import type { LinkedWorkflowDefinitionModel } from "@/api/generated/types/LinkedWorkflowDefinitionModel"
import { StudioNameField } from "./studio-name-field"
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
          <SelectValue placeholder={placeholder}>
            {options.find((opt) => opt.value === value)?.label ?? value}
          </SelectValue>
        </SelectTrigger>
        <SelectContent className="studio-inspector-options">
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
  const { t: workflowT } = useWorkflowTranslation()
  const { labels } = useWorkflowLabelsQuery()
  const { labelIds } = useDefinitionLabelsQuery(targetId)
  const { assignDefinitionLabels, isAssigningLabels } = useWorkflowLabelMutations()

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
      <Label className="text-xs">
        {workflowT("workflows.text.classification_labels", {
          defaultValue: "Classification Labels",
        })}
      </Label>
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
                active ? "ring-2 ring-primary/40" : "opacity-55 hover:opacity-100"
              }`}
            >
              <WorkflowLabelPill
                label={lbl}
                className="rounded-xl text-left [&>span:last-child]:whitespace-normal"
              />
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

function UsableAsActivityToggle({
  usable,
  readOnly,
  onToggle,
}: Readonly<{
  usable: boolean
  readOnly?: boolean
  onToggle: (checked: boolean) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 p-3">
      <div className="min-w-0 flex-1">
        <div className="text-xs font-semibold">
          {workflowT("workflows.text.usable_as_activity", { defaultValue: "Usable as Activity" })}
        </div>
        <p className="text-[11px] text-muted-foreground">
          {_resumeT("workflows.text.resume_cc5e53ed02", {
            defaultValue: "Expose this workflow inside the Studio Activity Toolbox.",
          })}
        </p>
      </div>
      <Switch
        className="shrink-0"
        checked={usable}
        disabled={readOnly}
        onCheckedChange={(checked) => onToggle(Boolean(checked))}
      />
    </div>
  )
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
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const usable = Boolean(model.usableAsActivity ?? model.options?.usableAsActivity)

  return (
    <div className="flex flex-col gap-3.5 p-3.5">
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.workflow_name", { defaultValue: "Workflow Name" })}
        </Label>
        <StudioNameField
          value={model.name ?? ""}
          disabled={readOnly}
          onChange={(name) => onUpdateMeta({ name })}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.description", { defaultValue: "Description" })}
        </Label>
        <Textarea
          rows={3}
          value={model.description ?? ""}
          disabled={readOnly}
          placeholder={_resumeT("workflows.text.resume_74406e0065", {
            defaultValue: "Describe what this workflow automates...",
          })}
          onChange={(e) => onUpdateMeta({ description: e.target.value })}
          className="text-xs"
        />
      </div>

      <WorkflowLabelAssignField
        targetId={model.id ?? model.definitionId ?? null}
        readOnly={readOnly}
      />

      <StrategySelectField
        label={_resumeT("workflows.text.resume_559c3ac177", {
          defaultValue: "Activation Strategy",
        })}
        placeholder={_resumeT("workflows.text.resume_7b5ab2c7dd", {
          defaultValue: "Default activation strategy",
        })}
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
        label={_resumeT("workflows.text.resume_530da4b30c", { defaultValue: "Incident Strategy" })}
        placeholder={_resumeT("workflows.text.resume_bf236bbe31", {
          defaultValue: "Default incident handling",
        })}
        value={toOptionalString(model.options?.incidentStrategyType)}
        options={incidentStrategies}
        disabled={readOnly}
        onChange={(val) =>
          onUpdateMeta({
            options: { ...model.options, incidentStrategyType: val },
          })
        }
      />

      <UsableAsActivityToggle
        usable={usable}
        readOnly={readOnly}
        onToggle={(checked) =>
          onUpdateMeta({
            usableAsActivity: checked,
            options: { ...model.options, usableAsActivity: checked },
          })
        }
      />
    </div>
  )
}
