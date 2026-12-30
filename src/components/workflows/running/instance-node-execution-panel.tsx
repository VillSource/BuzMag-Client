import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import type { ActivityExecutionRecord } from "@/api/generated/types/ActivityExecutionRecord"
import type { ResolvedVariableModel } from "@/api/generated/types/ResolvedVariableModel"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  JsonPayloadCard,
  SelectedStepExecutions,
} from "@/components/workflows/running/instance-step-executions"
import { StudioNodeSubflowsCard } from "@/components/workflows/studio/studio-node-subflows-card"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function InstanceStateTabContent({
  instance,
  variables,
}: Readonly<{
  instance: WorkflowInstanceModel
  variables: ResolvedVariableModel[]
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const incidents = instance.workflowState?.incidents ?? []

  return (
    <TabsContent value="state" className="m-0 flex flex-col gap-3.5 p-3.5">
      {incidents.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-destructive">
            {_resumeT("workflows.text.resume_128f7f109a", { defaultValue: "Incidents (" })}
            {incidents.length})
          </span>
          {incidents.map((inc, idx) => (
            <div
              key={inc.activityId ?? idx}
              className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
            >
              <div className="break-words font-semibold">
                {inc.activityType} ({inc.activityId})
              </div>
              <p className="mt-1 break-words font-mono text-[11px]">{inc.message}</p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="text-xs font-semibold">
          {_resumeT("workflows.text.resume_02bba6e1df", {
            defaultValue: "Resolved Variables (",
          })}
          {variables.length})
        </span>
        {variables.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            {workflowT("workflows.text.no_runtime_variables_recorded_on_this_instance", {
              defaultValue: "No runtime variables recorded on this instance.",
            })}
          </p>
        ) : (
          variables.map((v, i) => (
            <div key={v.id ?? v.name ?? i} className="rounded-xl border bg-card p-2.5 text-xs">
              <div className="break-words font-semibold">{v.name || v.id}</div>
              <pre className="mt-1 max-h-44 overflow-auto font-mono text-[11px] text-muted-foreground">
                {typeof v.value === "string" ||
                typeof v.value === "number" ||
                typeof v.value === "boolean"
                  ? String(v.value)
                  : JSON.stringify(v.value ?? null, null, 2)}
              </pre>
            </div>
          ))
        )}
      </div>

      <JsonPayloadCard
        title={workflowT("workflows.text.workflow_input", { defaultValue: "Workflow Input" })}
        payload={instance.workflowState?.input}
      />
      <JsonPayloadCard
        title={workflowT("workflows.text.workflow_output", { defaultValue: "Workflow Output" })}
        payload={instance.workflowState?.output}
      />
    </TabsContent>
  )
}

export interface InstanceNodeExecutionPanelProps {
  instance: WorkflowInstanceModel
  selectedNode: ElsaCanvasNode | null
  executions: ActivityExecutionRecord[]
  variables: ResolvedVariableModel[]
  isLoadingExecutions?: boolean
  onOpenSubflow?: (segment: SubflowPathSegment) => void
}

export function InstanceNodeExecutionPanel(props: Readonly<InstanceNodeExecutionPanelProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { instance, selectedNode, executions, variables, isLoadingExecutions, onOpenSubflow } =
    props
  const activeDefault = selectedNode ? "step" : "state"

  return (
    <Tabs
      key={activeDefault}
      defaultValue={activeDefault}
      className="flex h-full min-h-0 flex-col bg-background"
    >
      {selectedNode && onOpenSubflow && (
        <StudioNodeSubflowsCard
          node={selectedNode}
          descriptor={selectedNode.data.descriptor}
          onOpenSubflow={onOpenSubflow}
        />
      )}

      <div className="border-b px-3.5 py-2">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="step" className="text-xs">
            {workflowT("workflows.text.step_inspector", { defaultValue: "Step Inspector" })}
          </TabsTrigger>
          <TabsTrigger value="state" className="text-xs">
            {workflowT("workflows.text.variables_incidents", {
              defaultValue: "Variables & Incidents",
            })}
          </TabsTrigger>
        </TabsList>
      </div>

      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        <TabsContent value="step" className="m-0 p-3.5">
          <SelectedStepExecutions
            selectedNode={selectedNode}
            executions={executions}
            isLoading={isLoadingExecutions}
          />
        </TabsContent>

        <InstanceStateTabContent instance={instance} variables={variables} />
      </ScrollArea>
    </Tabs>
  )
}
