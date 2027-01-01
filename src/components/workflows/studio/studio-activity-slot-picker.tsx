import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { GitBranchIcon, ListOrderedIcon, PlusIcon, RefreshCwIcon, XIcon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { ExpressionDescriptorModel } from "@/api/generated/types/ExpressionDescriptorModel"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Button } from "@/components/ui/button"
import { CategoryIcon } from "@/components/workflows/shared/workflow-status-badges"
import { ActivityPickerDialog } from "@/components/workflows/studio/studio-activity-picker-modal"
import { SlotAssignedBody } from "@/components/workflows/studio/studio-activity-slot-body"
import {
  instantiateActivityNode,
  shortActivityTypeName,
} from "@/lib/workflows/elsa-flowchart-helpers"
import { resolveCategoryVisual } from "@/lib/workflows/elsa-port-resolver"
import type { ElsaActivityJson, SelectOptionItem } from "@/lib/workflows/workflow-types"

export interface StudioActivitySlotCardProps {
  title: string
  hint?: string
  activity: ElsaActivityJson | null | undefined
  preferTriggers?: boolean
  descriptorMap: Map<string, ActivityDescriptor>
  categorizedDescriptors: Array<{ category: string; items: ActivityDescriptor[] }>
  expressionDescriptors: ExpressionDescriptorModel[]
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  storageDriverOptions?: SelectOptionItem[]
  readOnly?: boolean
  onChangeActivity: (next: ElsaActivityJson | null) => void
  onCreateVariable?: (
    name: string,
    typeName: string,
    storageDriverTypeName?: string | null
  ) => string | null
  onOpenSubflow?: (kind?: "flowchart" | "sequence") => void
}

function EmptySlotButtons({
  readOnly,
  onPickClick,
  onOpenSubflow,
}: Readonly<{
  readOnly?: boolean
  onPickClick: () => void
  onOpenSubflow?: (kind?: "flowchart" | "sequence") => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-wrap gap-1.5">
      <Button
        type="button"
        variant="outline"
        size="sm"
        disabled={readOnly}
        className="h-7 text-xs"
        onClick={onPickClick}
      >
        <PlusIcon className="size-3" />
        {workflowT("workflows.text.select_activity", { defaultValue: "Select Activity" })}
      </Button>
      {onOpenSubflow && (
        <>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={readOnly}
            className="h-7 text-xs"
            onClick={() => onOpenSubflow("sequence")}
          >
            <ListOrderedIcon className="size-3" />
            {workflowT("workflowsUi.shared.kinds.sequence.label")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={readOnly}
            className="h-7 text-xs"
            onClick={() => onOpenSubflow("flowchart")}
          >
            <GitBranchIcon className="size-3" />
            {workflowT("workflowsUi.shared.kinds.flowchart.label")}
          </Button>
        </>
      )}
    </div>
  )
}

function SlotHeader({
  title,
  hint,
  canEdit,
  onReplace,
  onClear,
}: Readonly<{
  title: string
  hint?: string
  canEdit: boolean
  onReplace: () => void
  onClear: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex items-center justify-between gap-2">
      <div className="min-w-0">
        <div className="text-xs font-semibold wrap-anywhere">{title}</div>
        {hint && <p className="text-[10px] text-muted-foreground">{hint}</p>}
      </div>
      {canEdit && (
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={workflowT("workflows.text.replace_activity", {
              defaultValue: "Replace activity",
            })}
            onClick={onReplace}
          >
            <RefreshCwIcon className="size-3" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={workflowT("workflows.text.clear_slot", { defaultValue: "Clear slot" })}
            onClick={onClear}
          >
            <XIcon className="size-3 text-destructive" />
          </Button>
        </div>
      )}
    </div>
  )
}

export function StudioActivitySlotCard({
  title: slotTitle,
  hint,
  activity,
  preferTriggers,
  descriptorMap,
  categorizedDescriptors,
  ...slotBodyProps
}: Readonly<StudioActivitySlotCardProps>) {
  const [pickerOpen, setPickerOpen] = React.useState(false)
  const { readOnly } = slotBodyProps
  const descriptor = activity ? descriptorMap.get(activity.type) : undefined
  const visual = resolveCategoryVisual(descriptor?.category, descriptor?.kind)
  const title = activity
    ? activity.name || descriptor?.displayName || shortActivityTypeName(activity.type)
    : ""

  const handlePick = (desc: ActivityDescriptor) => {
    const created = instantiateActivityNode({
      descriptor: desc,
      position: { x: 0, y: 0 },
      existingIds: new Set([activity?.id ?? ""]),
      descriptorMap,
    })
    slotBodyProps.onChangeActivity(created.data.activity)
  }

  return (
    <div className="flex flex-col gap-2 rounded-xl border bg-muted/15 p-2.5">
      <SlotHeader
        title={slotTitle}
        hint={hint}
        canEdit={Boolean(!readOnly && activity)}
        onReplace={() => setPickerOpen(true)}
        onClear={() => slotBodyProps.onChangeActivity(null)}
      />
      {activity ? (
        <div className="flex flex-col gap-2 rounded-lg border bg-card p-2">
          <div className="flex items-center gap-1.5 text-xs">
            <CategoryIcon
              iconKey={visual.iconKey}
              className={`size-3.5 shrink-0 ${visual.iconTextClass}`}
            />
            <span className="min-w-0 font-semibold wrap-anywhere">{title}</span>
          </div>
          <SlotAssignedBody activity={activity} descriptor={descriptor} {...slotBodyProps} />
        </div>
      ) : (
        <EmptySlotButtons
          readOnly={readOnly}
          onPickClick={() => setPickerOpen(true)}
          onOpenSubflow={slotBodyProps.onOpenSubflow}
        />
      )}
      <ActivityPickerDialog
        open={pickerOpen}
        title={slotTitle}
        preferTriggers={preferTriggers}
        categorizedDescriptors={categorizedDescriptors}
        onOpenChange={setPickerOpen}
        onPick={handlePick}
      />
    </div>
  )
}
