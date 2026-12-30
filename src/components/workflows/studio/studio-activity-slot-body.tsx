import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { GitBranchIcon, LayersIcon, ListOrderedIcon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { ExpressionDescriptorModel } from "@/api/generated/types/ExpressionDescriptorModel"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { StudioInputField } from "@/components/workflows/studio/studio-input-field"
import { StudioSlotOutputsSection } from "@/components/workflows/studio/studio-slot-outputs-section"
import { switchContainerKind } from "@/lib/workflows/elsa-subworkflow"
import type { ElsaActivityJson, SelectOptionItem } from "@/lib/workflows/workflow-types"

const CONTAINER_TYPES = new Set(["Elsa.Flowchart", "Elsa.Sequence", "Elsa.StateMachine"])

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
            {isSeq
              ? workflowT("workflowsUi.shared.kinds.sequence.label")
              : workflowT("workflowsUi.shared.kinds.flowchart.label")}
          </Badge>
          <span className="text-muted-foreground">
            {workflowT("workflowsUi.studio.slot.stepCount", { count: stepCount })}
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
          {isSeq
            ? workflowT("workflowsUi.shared.kinds.flowchart.label")
            : workflowT("workflowsUi.shared.kinds.sequence.label")}
        </Button>
      )}
    </div>
  )
}

export interface SlotAssignedBodyProps {
  activity: ElsaActivityJson
  descriptor?: ActivityDescriptor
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

export function SlotAssignedBody(props: Readonly<SlotAssignedBodyProps>) {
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
