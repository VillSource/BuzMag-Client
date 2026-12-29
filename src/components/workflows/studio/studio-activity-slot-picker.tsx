import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import {
  GitBranchIcon,
  LayersIcon,
  ListOrderedIcon,
  PlusIcon,
  RefreshCwIcon,
  XIcon,
} from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { ExpressionDescriptorModel } from "@/api/generated/types/ExpressionDescriptorModel"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { CategoryIcon } from "@/components/workflows/shared/workflow-status-badges"
import { ActivityPickerDialog } from "@/components/workflows/studio/studio-activity-picker-modal"
import { StudioInputField } from "@/components/workflows/studio/studio-input-field"
import { StudioSlotOutputsSection } from "@/components/workflows/studio/studio-slot-outputs-section"
import {
  instantiateActivityNode,
  shortActivityTypeName,
} from "@/lib/workflows/elsa-flowchart-helpers"
import { resolveCategoryVisual } from "@/lib/workflows/elsa-port-resolver"
import { switchContainerKind } from "@/lib/workflows/elsa-subworkflow"
import type { ElsaActivityJson, SelectOptionItem } from "@/lib/workflows/workflow-types"

const CONTAINER_TYPES = new Set(["Elsa.Flowchart", "Elsa.Sequence", "Elsa.StateMachine"])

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

function ContainerSlotBody({
  activity,
  readOnly,
  onChangeActivity,
  onOpenSubflow,
}: Readonly<{
  activity: ElsaActivityJson
  readOnly?: boolean
  onChangeActivity: (next: ElsaActivityJson | null) => void
  onOpenSubflow?: (kind?: "flowchart" | "sequence") => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const stepCount = Array.isArray(activity.activities) ? activity.activities.length : 0
  const isSeq = activity.type === "Elsa.Sequence"
  const nextKind: "flowchart" | "sequence" = isSeq ? "flowchart" : "sequence"

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 rounded-lg bg-muted/30 px-2.5 py-2 text-xs">
        <div className="flex items-center gap-1.5">
          <Badge variant="secondary" className="font-mono text-[10px]">
            {isSeq ? "Sequence" : "Flowchart"}
          </Badge>
          <span className="text-muted-foreground">
            {stepCount} {stepCount === 1 ? "step" : "steps"}
          </span>
        </div>
        {onOpenSubflow && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            className="h-7 text-xs"
            onClick={() => onOpenSubflow()}
          >
            <LayersIcon className="size-3" />
            {workflowT("workflows.text.open", { defaultValue: "Open" })}
          </Button>
        )}
      </div>
      {!readOnly && activity.type !== "Elsa.StateMachine" && (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="h-6 self-start px-1.5 text-[11px] text-muted-foreground"
          onClick={() =>
            onChangeActivity(switchContainerKind(activity, nextKind) as ElsaActivityJson)
          }
        >
          {isSeq ? <GitBranchIcon className="size-3" /> : <ListOrderedIcon className="size-3" />}
          {_resumeT("workflows.text.resume_87de32553c", { defaultValue: "Switch to" })}{" "}
          {isSeq ? "Flowchart" : "Sequence"}
        </Button>
      )}
    </div>
  )
}

type SlotAssignedBodyProps = Pick<
  StudioActivitySlotCardProps,
  | "expressionDescriptors"
  | "definitionId"
  | "variables"
  | "workflowInputs"
  | "workflowOutputs"
  | "storageDriverOptions"
  | "readOnly"
  | "onChangeActivity"
  | "onCreateVariable"
  | "onOpenSubflow"
> & {
  activity: ElsaActivityJson
  descriptor?: ActivityDescriptor
}

function SlotAssignedBody(props: Readonly<SlotAssignedBodyProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { activity, descriptor } = props
  if (CONTAINER_TYPES.has(activity.type)) {
    return (
      <ContainerSlotBody
        activity={activity}
        readOnly={props.readOnly}
        onChangeActivity={props.onChangeActivity}
        onOpenSubflow={props.onOpenSubflow}
      />
    )
  }
  const browsableInputs = (descriptor?.inputs ?? [])
    .filter((inp) => inp.isBrowsable !== false && Boolean(inp.name))
    .toSorted((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0))
  return (
    <div className="flex flex-col gap-2">
      {browsableInputs.map((inputDesc) => (
        <StudioInputField
          key={inputDesc.name}
          activity={activity}
          descriptor={inputDesc}
          expressionDescriptors={props.expressionDescriptors}
          definitionId={props.definitionId}
          variables={props.variables}
          workflowInputs={props.workflowInputs}
          workflowOutputs={props.workflowOutputs}
          readOnly={props.readOnly}
          onChangeActivity={(next) => props.onChangeActivity(next)}
        />
      ))}
      <StudioSlotOutputsSection
        activity={activity}
        descriptor={descriptor}
        variables={props.variables}
        workflowOutputs={props.workflowOutputs}
        storageDriverOptions={props.storageDriverOptions}
        readOnly={props.readOnly}
        onChangeActivity={(next) => props.onChangeActivity(next)}
        onCreateVariable={props.onCreateVariable}
      />
      {props.onOpenSubflow && (
        <div className="flex flex-wrap gap-1.5 border-t pt-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() => props.onOpenSubflow?.("sequence")}
          >
            <ListOrderedIcon className="size-3" />
            {workflowT("workflows.text.wrap_in_sequence", { defaultValue: "Wrap in Sequence" })}
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="h-7 text-xs"
            onClick={() => props.onOpenSubflow?.("flowchart")}
          >
            <GitBranchIcon className="size-3" />
            {workflowT("workflows.text.wrap_in_flowchart", { defaultValue: "Wrap in Flowchart" })}
          </Button>
        </div>
      )}
    </div>
  )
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
            Sequence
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
            Flowchart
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
        <div className="truncate text-xs font-semibold">{title}</div>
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
            <span className="truncate font-semibold">{title}</span>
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
