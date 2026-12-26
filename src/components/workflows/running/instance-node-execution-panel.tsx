import { AlertTriangleIcon, MousePointerClickIcon } from "lucide-react"
import type { ActivityExecutionRecord } from "@/api/generated/types/ActivityExecutionRecord"
import type { ResolvedVariableModel } from "@/api/generated/types/ResolvedVariableModel"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ActivityStatusBadge } from "@/components/workflows/shared/workflow-status-badges"
import { StudioNodeSubflowsCard } from "@/components/workflows/studio/studio-node-subflows-card"
import {
  computeInstanceDurationMs,
  formatDurationMs,
  formatRelativeTimestamp,
} from "@/lib/workflows/elsa-instance-parsers"
import type { SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type { ElsaCanvasNode } from "@/lib/workflows/workflow-types"

function JsonPayloadCard({
  title,
  payload,
}: Readonly<{
  title: string
  payload: unknown
}>) {
  if (
    payload === null ||
    payload === undefined ||
    (typeof payload === "object" && Object.keys(payload as object).length === 0)
  ) {
    return null
  }
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[11px] font-semibold text-muted-foreground">
        {title}
      </span>
      <pre className="max-h-44 overflow-auto rounded-lg border bg-muted/40 p-2 font-mono text-[11px] leading-relaxed">
        {JSON.stringify(payload, null, 2)}
      </pre>
    </div>
  )
}

function SelectedStepExecutions({
  selectedNode,
  executions,
  isLoading,
}: Readonly<{
  selectedNode: ElsaCanvasNode | null
  executions: ActivityExecutionRecord[]
  isLoading?: boolean
}>) {
  if (!selectedNode) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 py-12 text-center text-xs text-muted-foreground">
        <MousePointerClickIcon className="size-5 opacity-60" />
        <p className="max-w-[220px]">
          Select any activity node on the canvas or a step in the journal to
          inspect evaluated inputs, outputs, and exceptions.
        </p>
      </div>
    )
  }

  if (isLoading) {
    return (
      <p className="py-8 text-center text-xs text-muted-foreground">
        Loading step execution telemetry...
      </p>
    )
  }

  if (executions.length === 0) {
    return (
      <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
        <strong className="break-words">{selectedNode.data.label}</strong> has
        not been executed in this workflow run.
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      {executions.map((rec, idx) => {
        const dur = computeInstanceDurationMs(rec.startedAt, rec.completedAt)
        return (
          <div
            key={rec.id ?? idx}
            className="flex flex-col gap-2.5 rounded-xl border bg-card p-3"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="min-w-0 truncate text-xs font-semibold">
                Visit #{idx + 1} · {rec.activityName || selectedNode.data.label}
              </span>
              <div className="shrink-0">
                <ActivityStatusBadge status={rec.status} />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px] text-muted-foreground">
              <span>Started: {formatRelativeTimestamp(rec.startedAt)}</span>
              <span className="text-right font-mono">
                Duration: {formatDurationMs(dur)}
              </span>
            </div>

            {rec.exception && (
              <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive">
                <div className="flex min-w-0 items-center gap-1.5 font-semibold">
                  <AlertTriangleIcon className="size-3.5 shrink-0" />
                  <span className="min-w-0 break-words">
                    {typeof rec.exception.type === "string" && rec.exception.type
                      ? rec.exception.type
                      : "Exception"}
                  </span>
                </div>
                <p className="mt-1 font-mono text-[11px] break-words">
                  {String(rec.exception.message ?? "")}
                </p>
              </div>
            )}

            <JsonPayloadCard
              title="Evaluated Activity Inputs (State)"
              payload={rec.activityState}
            />
            <JsonPayloadCard title="Outputs" payload={rec.outputs} />
            <JsonPayloadCard title="Properties" payload={rec.properties} />
          </div>
        )
      })}
    </div>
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
  const { instance, selectedNode, executions, variables, isLoadingExecutions, onOpenSubflow } = props
  const incidents = instance.workflowState?.incidents ?? []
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
            Step Inspector
          </TabsTrigger>
          <TabsTrigger value="state" className="text-xs">
            Variables & Incidents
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

        <TabsContent value="state" className="m-0 flex flex-col gap-3.5 p-3.5">
          {incidents.length > 0 && (
            <div className="flex flex-col gap-2">
              <span className="text-xs font-semibold text-destructive">
                Incidents ({incidents.length})
              </span>
              {incidents.map((inc, idx) => (
                <div
                  key={inc.activityId ?? idx}
                  className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive"
                >
                  <div className="break-words font-semibold">
                    {inc.activityType} ({inc.activityId})
                  </div>
                  <p className="mt-1 break-words font-mono text-[11px]">
                    {inc.message}
                  </p>
                </div>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-2">
            <span className="text-xs font-semibold">
              Resolved Variables ({variables.length})
            </span>
            {variables.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                No runtime variables recorded on this instance.
              </p>
            ) : (
              variables.map((v, i) => (
                <div
                  key={v.id ?? v.name ?? i}
                  className="rounded-xl border bg-card p-2.5 text-xs"
                >
                  <div className="break-words font-semibold">
                    {v.name || v.id}
                  </div>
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
            title="Workflow Input"
            payload={instance.workflowState?.input}
          />
          <JsonPayloadCard
            title="Workflow Output"
            payload={instance.workflowState?.output}
          />
        </TabsContent>
      </ScrollArea>
    </Tabs>
  )
}
