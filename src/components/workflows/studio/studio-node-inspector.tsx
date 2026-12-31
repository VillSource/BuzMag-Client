import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { CopyIcon, Trash2Icon } from "lucide-react"
import type { ExpressionDescriptorModel } from "@/api/generated/types/ExpressionDescriptorModel"
import type { InputDefinition } from "@/api/generated/types/InputDefinition"
import type { InputDescriptor } from "@/api/generated/types/InputDescriptor"
import type { OutputDefinition } from "@/api/generated/types/OutputDefinition"
import type { VariableDefinition } from "@/api/generated/types/VariableDefinition"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { CategoryIcon } from "@/components/workflows/shared/workflow-status-badges"
import { StudioForkBranchesField } from "@/components/workflows/studio/studio-fork-branches-field"
import { StudioInputField } from "@/components/workflows/studio/studio-input-field"
import { StudioNodeSubflowsCard } from "@/components/workflows/studio/studio-node-subflows-card"
import {
  NodeCommonTab,
  NodeOutputsTab,
} from "@/components/workflows/studio/studio-node-inspector-tabs"
import { StudioSwitchCasesField } from "@/components/workflows/studio/studio-switch-cases-field"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type { ElsaActivityJson, ElsaCanvasNode } from "@/lib/workflows/workflow-types"

export interface StudioNodeInspectorProps {
  node: ElsaCanvasNode
  expressionDescriptors: ExpressionDescriptorModel[]
  definitionId?: string | null
  variables: VariableDefinition[]
  workflowInputs: InputDefinition[]
  workflowOutputs: OutputDefinition[]
  readOnly?: boolean
  onUpdateActivity: (updater: (prev: ElsaActivityJson) => ElsaActivityJson) => void
  onOpenSubflow?: (segment: SubflowPathSegment) => void
  onCloneNode?: () => void
  onDeleteNode: () => void
}

function NodeInspectorHeader({
  node,
  readOnly,
  onCloneNode,
  onDeleteNode,
}: Readonly<{
  node: ElsaCanvasNode
  readOnly?: boolean
  onCloneNode?: () => void
  onDeleteNode: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { activity, categoryVisual } = node.data
  return (
    <div className="flex items-start justify-between gap-2 border-b px-3.5 py-3">
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <CategoryIcon
            iconKey={categoryVisual.iconKey}
            className={`size-3.5 shrink-0 ${categoryVisual.iconTextClass}`}
          />
          <span className="max-h-16 overflow-y-auto text-sm font-semibold wrap-anywhere">
            {node.data.label}
          </span>
        </div>
        <p className="mt-0.5 max-h-16 overflow-y-auto font-mono text-[11px] text-muted-foreground wrap-anywhere">
          {activity.type} · #{activity.id}
        </p>
      </div>
      {!readOnly && (
        <div className="flex shrink-0 items-center gap-0.5">
          {onCloneNode && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              title={workflowT("workflows.text.duplicate_activity_node_ctrl_d", {
                defaultValue: "Duplicate activity node (Ctrl+D)",
              })}
              onClick={onCloneNode}
            >
              <CopyIcon className="size-3.5" />
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            title={workflowT("workflows.text.delete_activity_node", {
              defaultValue: "Delete activity node",
            })}
            onClick={onDeleteNode}
          >
            <Trash2Icon className="size-4 text-destructive" />
          </Button>
        </div>
      )}
    </div>
  )
}

type NodeInputsTabContentProps = Pick<
  StudioNodeInspectorProps,
  | "expressionDescriptors"
  | "definitionId"
  | "variables"
  | "workflowInputs"
  | "workflowOutputs"
  | "readOnly"
  | "onUpdateActivity"
> & {
  activity: ElsaActivityJson
  browsableInputs: InputDescriptor[]
  flags: { isSwitchNode: boolean; isForkNode: boolean; inputCount: number }
}

function NodeInputsTabContent(props: Readonly<NodeInputsTabContentProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { activity, browsableInputs, flags } = props
  const handleReplace = (next: ElsaActivityJson) => props.onUpdateActivity(() => next)

  return (
    <TabsContent value="inputs" className="m-0 flex flex-col gap-2.5 p-3.5">
      {flags.isSwitchNode && (
        <StudioSwitchCasesField
          activity={activity}
          definitionId={props.definitionId}
          variables={props.variables}
          workflowInputs={props.workflowInputs}
          workflowOutputs={props.workflowOutputs}
          readOnly={props.readOnly}
          onChangeActivity={handleReplace}
        />
      )}
      {flags.isForkNode && (
        <StudioForkBranchesField
          activity={activity}
          readOnly={props.readOnly}
          onChangeActivity={handleReplace}
        />
      )}
      {flags.inputCount === 0 && (
        <p className="py-6 text-center text-xs text-muted-foreground">
          {workflowT("workflows.text.no_input_properties_required_for_this_activity", {
            defaultValue: "No input properties required for this activity.",
          })}
        </p>
      )}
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
          onChangeActivity={handleReplace}
        />
      ))}
    </TabsContent>
  )
}

export function StudioNodeInspector(props: Readonly<StudioNodeInspectorProps>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const { node, variables, readOnly, onUpdateActivity, onCloneNode, onDeleteNode } = props
  const { activity, descriptor } = node.data
  const isSwitchNode = /Switch/i.test(activity.type)
  const isForkNode = /Fork/i.test(activity.type)

  const browsableInputs = React.useMemo(
    () =>
      (descriptor?.inputs ?? [])
        .filter(
          (inp) =>
            inp.isBrowsable !== false &&
            Boolean(inp.name) &&
            !(isSwitchNode && inp.name?.toLowerCase() === "cases") &&
            !(isForkNode && inp.name?.toLowerCase() === "branches")
        )
        .toSorted((a, b) => Number(a.order ?? 0) - Number(b.order ?? 0)),
    [descriptor?.inputs, isForkNode, isSwitchNode]
  )

  const inputCount = browsableInputs.length + (isSwitchNode ? 1 : 0) + (isForkNode ? 1 : 0)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <NodeInspectorHeader
        node={node}
        readOnly={readOnly}
        onCloneNode={onCloneNode}
        onDeleteNode={onDeleteNode}
      />

      {props.onOpenSubflow && (
        <StudioNodeSubflowsCard
          node={node}
          descriptor={node.data.descriptor}
          onOpenSubflow={props.onOpenSubflow}
        />
      )}

      <Tabs defaultValue="inputs" className="flex min-h-0 flex-1 flex-col">
        <div className="border-b px-3.5 py-2">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="inputs" className="text-xs">
              {_resumeT("workflows.text.resume_b10997f84c", { defaultValue: "Inputs (" })}
              {inputCount})
            </TabsTrigger>
            <TabsTrigger value="outputs" className="text-xs">
              {workflowT("workflows.text.outputs", { defaultValue: "Outputs" })}
            </TabsTrigger>
            <TabsTrigger value="common" className="text-xs">
              {workflowT("workflows.text.common", { defaultValue: "Common" })}
            </TabsTrigger>
          </TabsList>
        </div>

        <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
          <NodeInputsTabContent
            activity={activity}
            browsableInputs={browsableInputs}
            flags={{ isSwitchNode, isForkNode, inputCount }}
            expressionDescriptors={props.expressionDescriptors}
            definitionId={props.definitionId}
            variables={variables}
            workflowInputs={props.workflowInputs}
            workflowOutputs={props.workflowOutputs}
            readOnly={readOnly}
            onUpdateActivity={onUpdateActivity}
          />
          <TabsContent value="outputs" className="m-0 p-3.5">
            <NodeOutputsTab
              node={node}
              variables={variables}
              workflowOutputs={props.workflowOutputs}
              readOnly={readOnly}
              onUpdateActivity={onUpdateActivity}
            />
          </TabsContent>
          <TabsContent value="common" className="m-0 p-3.5">
            <NodeCommonTab
              activity={activity}
              fallbackName={descriptor?.displayName || activity.id}
              readOnly={readOnly}
              onUpdateActivity={onUpdateActivity}
            />
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </div>
  )
}
