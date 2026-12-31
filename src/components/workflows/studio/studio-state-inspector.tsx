import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CopyIcon, Trash2Icon } from "lucide-react"
import type { ActivityDescriptor } from "@/api/generated/types/ActivityDescriptor"
import type { ExpressionDescriptorModel } from "@/api/generated/types/ExpressionDescriptorModel"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Switch } from "@/components/ui/switch"
import { StudioActivitySlotCard } from "@/components/workflows/studio/studio-activity-slot-picker"
import { StateOutboundSection } from "@/components/workflows/studio/studio-state-outbound-section"
import { type SubflowPathSegment, toPreferredContainerType } from "@/lib/workflows/elsa-subworkflow"
import type {
  ElsaActivityJson,
  ElsaCanvasEdge,
  ElsaCanvasNode,
  SelectOptionItem,
} from "@/lib/workflows/workflow-types"

export interface StudioStateInspectorProps {
  node: ElsaCanvasNode
  allStates: ElsaCanvasNode[]
  outboundEdges: ElsaCanvasEdge[]
  descriptorMap: Map<string, ActivityDescriptor>
  categorizedDescriptors: Array<{ category: string; items: ActivityDescriptor[] }>
  expressionDescriptors: ExpressionDescriptorModel[]
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  storageDriverOptions?: SelectOptionItem[]
  readOnly?: boolean
  onRenameState: (oldId: string, nextName: string) => string | null
  onSetInitial: (stateId: string) => void
  onUpdateActivity: (updater: (prev: ElsaActivityJson) => ElsaActivityJson) => void
  onAddTransition: (fromId: string, toId: string) => void
  onSelectTransition: (edgeId: string) => void
  onReorderTransition: (fromId: string, edgeId: string, dir: "up" | "down") => void
  onOpenSubflow?: (segment: SubflowPathSegment) => void
  onCreateVariable?: (
    name: string,
    typeName: string,
    storageDriverTypeName?: string | null
  ) => string | null
  onCloneState: () => void
  onDeleteState: () => void
}

function StateInspectorHeader({
  stateId,
  isInitial,
  isTerminal,
  readOnly,
  onCloneState,
  onDeleteState,
}: Readonly<{
  stateId: string
  isInitial: boolean
  isTerminal: boolean
  readOnly?: boolean
  onCloneState: () => void
  onDeleteState: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex items-center justify-between gap-2 border-b px-3.5 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <span className="min-w-0 max-h-16 overflow-y-auto text-sm font-semibold wrap-anywhere">
            {stateId}
          </span>
          {isInitial && (
            <Badge
              variant="outline"
              className="border-emerald-500/40 bg-emerald-500/10 text-[10px] text-emerald-700 dark:text-emerald-300"
            >
              {workflowT("workflows.text.initial", { defaultValue: "Initial" })}
            </Badge>
          )}
          {isTerminal && (
            <Badge
              variant="outline"
              className="border-amber-500/40 bg-amber-500/10 text-[10px] text-amber-700 dark:text-amber-300"
            >
              {workflowT("workflows.text.terminal", { defaultValue: "Terminal" })}
            </Badge>
          )}
        </div>
        <p className="mt-0.5 font-mono text-[11px] text-muted-foreground">Elsa.State</p>
      </div>
      {!readOnly && (
        <div className="flex shrink-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title={workflowT("workflows.text.clone_state", { defaultValue: "Clone state" })}
            onClick={onCloneState}
          >
            <CopyIcon className="size-3.5" />
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title={workflowT("workflows.text.delete_state", { defaultValue: "Delete state" })}
            onClick={onDeleteState}
          >
            <Trash2Icon className="size-4 text-destructive" />
          </Button>
        </div>
      )}
    </div>
  )
}

function StateNameField({
  stateId,
  readOnly,
  onRenameState,
}: Readonly<{
  stateId: string
  readOnly?: boolean
  onRenameState: (oldId: string, nextName: string) => string | null
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [nameDraft, setNameDraft] = React.useState(stateId)
  const [renameError, setRenameError] = React.useState<string | null>(null)
  const commit = () => setRenameError(onRenameState(stateId, nameDraft))

  return (
    <div className="flex flex-col gap-1.5">
      <Label className="text-xs">
        {workflowT("workflows.text.state_name", { defaultValue: "State Name" })}
      </Label>
      <Input
        value={nameDraft}
        disabled={readOnly}
        onChange={(e) => {
          setNameDraft(e.target.value)
          setRenameError(null)
        }}
        onBlur={commit}
        onKeyDown={(e) => e.key === "Enter" && commit()}
        className="h-8 text-xs"
      />
      {renameError && <p className="text-[11px] text-destructive">{renameError}</p>}
    </div>
  )
}

export function StudioStateInspector(props: Readonly<StudioStateInspectorProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { node, readOnly } = props
  const isInitial = Boolean(node.data.stateMeta?.isInitial)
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
  const makeSubflow = (slotKey: "entry" | "exit", label: string) =>
    props.onOpenSubflow
      ? (kind?: "flowchart" | "sequence") =>
          props.onOpenSubflow?.({
            nodeId: node.id,
            slotKey,
            ownerKind: "state",
            label: `${node.id} · ${label}`,
            preferredContainerType: toPreferredContainerType(kind),
          })
      : undefined

  return (
    <div className="flex h-full min-h-0 flex-col">
      <StateInspectorHeader
        stateId={node.id}
        isInitial={isInitial}
        isTerminal={props.outboundEdges.length === 0}
        readOnly={readOnly}
        onCloneState={props.onCloneState}
        onDeleteState={props.onDeleteState}
      />
      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <div className="flex flex-col gap-3 p-3.5">
          <StateNameField
            key={node.id}
            stateId={node.id}
            readOnly={readOnly}
            onRenameState={props.onRenameState}
          />
          <div className="flex items-center justify-between gap-3 rounded-xl border bg-muted/20 p-3">
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold">
                {workflowT("workflowsUi.studio.stateInspector.initialState")}
              </div>
              <p className="text-[11px] text-muted-foreground">
                {workflowT("workflows.text.start_the_state_machine_in_this_state", {
                  defaultValue: "Start the state machine in this state.",
                })}
              </p>
            </div>
            <Switch
              checked={isInitial}
              disabled={readOnly}
              onCheckedChange={() => props.onSetInitial(node.id)}
            />
          </div>
          <StudioActivitySlotCard
            {...slotShared}
            title={workflowT("workflowsUi.studio.stateInspector.onEntryTitle")}
            hint={workflowT("workflowsUi.studio.stateInspector.onEntryHint")}
            activity={(node.data.activity.entry as ElsaActivityJson | null) ?? null}
            onChangeActivity={(next) =>
              props.onUpdateActivity((prev) => ({ ...prev, entry: next }))
            }
            onOpenSubflow={makeSubflow("entry", "Entry")}
          />
          <StudioActivitySlotCard
            {...slotShared}
            title={workflowT("workflowsUi.studio.stateInspector.onExitTitle")}
            hint={workflowT("workflowsUi.studio.stateInspector.onExitHint")}
            activity={(node.data.activity.exit as ElsaActivityJson | null) ?? null}
            onChangeActivity={(next) => props.onUpdateActivity((prev) => ({ ...prev, exit: next }))}
            onOpenSubflow={makeSubflow("exit", "Exit")}
          />
          <StateOutboundSection
            nodeId={node.id}
            allStates={props.allStates}
            outboundEdges={props.outboundEdges}
            readOnly={readOnly}
            onAddTransition={props.onAddTransition}
            onSelectTransition={props.onSelectTransition}
            onReorderTransition={props.onReorderTransition}
          />
        </div>
      </ScrollArea>
    </div>
  )
}
