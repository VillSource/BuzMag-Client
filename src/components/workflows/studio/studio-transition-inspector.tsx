import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { ArrowRightIcon, Trash2Icon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { ExpressionDescriptorModel } from "@/api/generated/types/ExpressionDescriptorModel"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { StudioActivitySlotCard } from "@/components/workflows/studio/studio-activity-slot-picker"
import {
  TransitionConditionSection,
  TransitionIdentityFields,
} from "@/components/workflows/studio/studio-transition-inspector-parts"
import { type SubflowPathSegment, toPreferredContainerType } from "@/lib/workflows/elsa-subworkflow"
import type {
  ElsaCanvasEdge,
  ElsaCanvasNode,
  ElsaStateMachineTransitionJson,
  SelectOptionItem,
} from "@/lib/workflows/workflow-types"

export interface StudioTransitionInspectorProps {
  edge: ElsaCanvasEdge
  states: ElsaCanvasNode[]
  descriptorMap: Map<string, ActivityDescriptor>
  categorizedDescriptors: Array<{ category: string; items: ActivityDescriptor[] }>
  expressionDescriptors: ExpressionDescriptorModel[]
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  storageDriverOptions?: SelectOptionItem[]
  readOnly?: boolean
  onUpdateTransition: (
    edgeId: string,
    updater: (prev: ElsaStateMachineTransitionJson) => ElsaStateMachineTransitionJson
  ) => void
  onDeleteTransition: (edgeId: string) => void
  onCreateVariable?: (
    name: string,
    typeName: string,
    storageDriverTypeName?: string | null
  ) => string | null
  onOpenSubflow?: (segment: SubflowPathSegment) => void
}

function resolveTransitionTitle(tr: ElsaStateMachineTransitionJson): string {
  return tr.displayName?.trim() || tr.name?.trim() || "Transition"
}

export function StudioTransitionInspector(props: Readonly<StudioTransitionInspectorProps>) {
  const { t: _resumeT } = useResumeTranslation()
  const { edge, states, readOnly } = props
  const tr = edge.data?.transition ?? { from: edge.source, to: edge.target }
  const update = (fn: (prev: ElsaStateMachineTransitionJson) => ElsaStateMachineTransitionJson) =>
    props.onUpdateTransition(edge.id, fn)
  const label = resolveTransitionTitle(tr)
  const slotShared = {
    descriptorMap: props.descriptorMap,
    categorizedDescriptors: props.categorizedDescriptors,
    expressionDescriptors: props.expressionDescriptors,
    definitionId: props.definitionId,
    variables: props.variables,
    workflowInputs: props.workflowInputs,
    workflowOutputs: props.workflowOutputs,
    storageDriverOptions: props.storageDriverOptions,
    readOnly,
    onCreateVariable: props.onCreateVariable,
  }
  const handleActionSubflow = props.onOpenSubflow
    ? (kind?: "flowchart" | "sequence") =>
        props.onOpenSubflow?.({
          nodeId: edge.id,
          slotKey: "action",
          ownerKind: "transition",
          label: `${label} · Action`,
          preferredContainerType: toPreferredContainerType(kind),
        })
    : undefined

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="flex items-center justify-between gap-2 border-b px-3.5 py-3">
        <div className="min-w-0 flex-1">
          <div className="max-h-16 overflow-y-auto text-sm font-semibold wrap-anywhere">
            {label}
          </div>
          <div className="mt-0.5 flex items-center gap-1 text-[11px] text-muted-foreground">
            <span className="min-w-0 max-h-16 overflow-y-auto font-mono wrap-anywhere">
              {tr.from}
            </span>
            <ArrowRightIcon className="size-3 shrink-0" />
            <span className="min-w-0 max-h-16 overflow-y-auto font-mono wrap-anywhere">
              {tr.to}
            </span>
          </div>
        </div>
        {!readOnly && (
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title={_resumeT("workflows.text.resume_eed69b314c", {
              defaultValue: "Delete transition",
            })}
            onClick={() => props.onDeleteTransition(edge.id)}
          >
            <Trash2Icon className="size-4 text-destructive" />
          </Button>
        )}
      </div>
      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-3 p-3.5">
          <TransitionIdentityFields
            tr={tr}
            stateIds={states.map((s) => s.id)}
            readOnly={readOnly}
            update={update}
          />
          <StudioActivitySlotCard
            {...slotShared}
            title={_resumeT("workflowsUi.studio.transition.whenTriggerTitle")}
            hint={_resumeT("workflowsUi.studio.transition.whenTriggerHint")}
            preferTriggers
            activity={tr.trigger ?? null}
            onChangeActivity={(next) => update((prev) => ({ ...prev, trigger: next }))}
          />
          <TransitionConditionSection
            condition={tr.condition}
            definitionId={props.definitionId}
            variables={props.variables}
            workflowInputs={props.workflowInputs}
            workflowOutputs={props.workflowOutputs}
            readOnly={readOnly}
            onChange={(next) => update((prev) => ({ ...prev, condition: next }))}
          />
          <StudioActivitySlotCard
            {...slotShared}
            title={_resumeT("workflowsUi.studio.transition.thenActionTitle")}
            hint={_resumeT("workflowsUi.studio.transition.thenActionHint")}
            activity={tr.action ?? null}
            onChangeActivity={(next) => update((prev) => ({ ...prev, action: next }))}
            onOpenSubflow={handleActionSubflow}
          />
        </div>
      </ScrollArea>
    </div>
  )
}
