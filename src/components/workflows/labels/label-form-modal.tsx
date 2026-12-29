import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import type { SaveWorkflowLabelInput } from "@/hooks/use-workflow-labels"
import type { WorkflowLabelModel } from "@/lib/workflows/workflow-types"

const PRESET_COLORS = [
  "#3b82f6",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#06b6d4",
  "#ec4899",
  "#64748b",
]

function LabelFormFields({
  initial,
  onSave,
}: Readonly<{
  initial: WorkflowLabelModel | null
  onSave: (input: SaveWorkflowLabelInput) => Promise<void>
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [name, setName] = React.useState(initial?.name ?? "")
  const [description, setDescription] = React.useState(initial?.description ?? "")
  const [color, setColor] = React.useState(initial?.color ?? "#3b82f6")

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    await onSave({ name, description, color })
  }

  return (
    <form
      id="workflow-label-form"
      onSubmit={(e) => void handleSubmit(e)}
      className="flex flex-col gap-3.5"
    >
      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.label_name", { defaultValue: "Label Name" })}
        </Label>
        <Input
          required
          value={name}
          placeholder={workflowT("workflows.text.e_g_hr_onboarding", {
            defaultValue: "e.g. HR Onboarding",
          })}
          onChange={(e) => setName(e.target.value)}
          className="h-8 text-xs"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.color_accent", { defaultValue: "Color Accent" })}
        </Label>
        <div className="flex flex-wrap items-center gap-2">
          {PRESET_COLORS.map((swatch) => (
            <button
              key={swatch}
              type="button"
              onClick={() => setColor(swatch)}
              style={{ backgroundColor: swatch }}
              className={`size-7 rounded-full transition-transform ${
                color === swatch
                  ? "scale-110 ring-2 ring-foreground ring-offset-2 ring-offset-background"
                  : "opacity-80 hover:opacity-100"
              }`}
            />
          ))}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.description", { defaultValue: "Description" })}
        </Label>
        <Textarea
          rows={2}
          value={description}
          placeholder={workflowT("workflows.text.optional_description", {
            defaultValue: "Optional description...",
          })}
          onChange={(e) => setDescription(e.target.value)}
          className="text-xs"
        />
      </div>
    </form>
  )
}

export function LabelFormModal({
  open,
  onOpenChange,
  initial,
  isPending,
  onSave,
}: Readonly<{
  open: boolean
  onOpenChange: (open: boolean) => void
  initial: WorkflowLabelModel | null
  isPending?: boolean
  onSave: (input: SaveWorkflowLabelInput) => Promise<void>
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <WorkflowResponsiveModal
      open={open}
      onOpenChange={onOpenChange}
      title={workflowT(
        initial ? "workflows.text.edit_workflow_label" : "workflows.text.create_workflow_label"
      )}
      description={workflowT(
        "workflows.text.organize_and_filter_workflow_blueprints_by_domain_or_team",
        { defaultValue: "Organize and filter workflow blueprints by domain or team." }
      )}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {workflowT("workflows.text.cancel", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="workflow-label-form" disabled={isPending}>
            {workflowT(isPending ? "workflows.text.saving_label" : "workflows.text.save_label")}
          </Button>
        </>
      }
    >
      <LabelFormFields
        key={open ? (initial?.id ?? "new-label") : "closed"}
        initial={initial}
        onSave={onSave}
      />
    </WorkflowResponsiveModal>
  )
}
