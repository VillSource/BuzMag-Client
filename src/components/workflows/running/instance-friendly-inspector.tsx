import type { TFunction } from "i18next"
import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { AlertTriangleIcon, ChevronDownIcon, ChevronUpIcon, XIcon } from "lucide-react"
import type { ActivityExecutionRecord } from "@/api/generated/types/ActivityExecutionRecord"
import type { ResolvedVariableModel } from "@/api/generated/types/ResolvedVariableModel"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { InspectStatusPill } from "@/components/workflows/canvas/elsa-inspect-node-parts"
import {
  CollapsibleJsonBlock,
  RunOverviewSection,
  WaitingActionsCard,
} from "@/components/workflows/running/instance-run-overview"
import { StudioNodeSubflowsCard } from "@/components/workflows/studio/studio-node-subflows-card"
import {
  computeInstanceDurationMs,
  formatDurationMs,
  formatRelativeTimestamp,
} from "@/lib/workflows/elsa-instance-parsers"
import { detectSubflowSlots, type SubflowPathSegment } from "@/lib/workflows/elsa-subworkflow"
import type {
  ElsaCanvasNode,
  NodeInspectMeta,
  WorkflowExecutionSummary,
} from "@/lib/workflows/workflow-types"

function resolveNodeStatusSentence(meta: NodeInspectMeta, t: TFunction): string {
  if (meta.status === "waiting") return t("workflowsUi.running.inspector.statusWaiting")
  if (meta.status === "running") return t("workflowsUi.running.inspector.statusRunning")
  if (meta.status === "faulted") return t("workflowsUi.running.inspector.statusFaulted")
  if (meta.status === "unreached") return t("workflowsUi.running.inspector.statusUnreached")
  return t("workflowsUi.running.inspector.statusVisited", { count: meta.visitCount })
}

function TelemetryRecordsBody({
  executions,
  isLoading,
}: Readonly<{
  executions: ActivityExecutionRecord[]
  isLoading?: boolean
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  if (isLoading)
    return (
      <p className="text-[11px] text-muted-foreground">
        {workflowT("workflows.text.loading_telemetry", { defaultValue: "Loading telemetry..." })}
      </p>
    )
  if (executions.length === 0) {
    return (
      <p className="text-[11px] text-muted-foreground">
        {workflowT("workflows.text.no_low_level_activity_records_recorded_directly_on_this_node", {
          defaultValue: "No low-level activity records recorded directly on this node.",
        })}
      </p>
    )
  }
  return (
    <>
      {executions.map((rec, idx) => (
        <div key={rec.id ?? idx} className="flex flex-col gap-2 rounded-lg border bg-card p-2.5">
          <div className="flex items-center justify-between text-[11px]">
            <span className="font-semibold">
              {_resumeT("workflows.text.resume_3141ef4f8e", { defaultValue: "Run #" })}
              {idx + 1}
            </span>
            <span className="font-mono text-muted-foreground">
              {formatDurationMs(computeInstanceDurationMs(rec.startedAt, rec.completedAt))}
            </span>
          </div>
          <div className="text-[10px] text-muted-foreground">
            {workflowT("workflows.text.started", { defaultValue: "Started" })}{" "}
            {formatRelativeTimestamp(rec.startedAt)}
          </div>
          <CollapsibleJsonBlock
            title={workflowT("workflows.text.inputs", { defaultValue: "Inputs" })}
            payload={rec.activityState}
          />
          <CollapsibleJsonBlock
            title={workflowT("workflows.text.outputs", { defaultValue: "Outputs" })}
            payload={rec.outputs}
          />
          <CollapsibleJsonBlock
            title={workflowT("workflows.text.properties", { defaultValue: "Properties" })}
            payload={rec.properties}
          />
        </div>
      ))}
    </>
  )
}

function TechnicalNodeTelemetry({
  node,
  executions,
  isLoading,
}: Readonly<{
  node: ElsaCanvasNode
  executions: ActivityExecutionRecord[]
  isLoading?: boolean
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [open, setOpen] = React.useState(false)
  return (
    <div className="rounded-xl border bg-muted/15">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
      >
        <span>
          {workflowT("workflows.text.technical_telemetry_json", {
            defaultValue: "Technical Telemetry & JSON",
          })}
        </span>
        {open ? <ChevronUpIcon className="size-3.5" /> : <ChevronDownIcon className="size-3.5" />}
      </button>

      {open && (
        <div className="flex flex-col gap-2.5 border-t p-3 text-xs">
          <div className="font-mono text-[10px] text-muted-foreground">
            {node.data.activity.type} · #{node.id}
          </div>
          <TelemetryRecordsBody executions={executions} isLoading={isLoading} />
        </div>
      )}
    </div>
  )
}

function SelectedNodeFriendlyBody({
  node,
  executions,
  isLoadingExecutions,
  onOpenSubflow,
  onSelectEdge,
}: Readonly<{
  node: ElsaCanvasNode
  executions: ActivityExecutionRecord[]
  isLoadingExecutions?: boolean
  onOpenSubflow?: (segment: SubflowPathSegment) => void
  onSelectEdge?: (edgeId: string) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  const inspect = node.data.inspectMeta
  const hasConfiguredSubflows = detectSubflowSlots(node.data.activity, node.data.descriptor).some(
    (slot) => slot.childCount > 0 || slot.hasContent
  )

  return (
    <div className="flex flex-col gap-3 p-3.5">
      {inspect && (
        <div className="rounded-xl border bg-muted/20 p-3 text-xs">
          <div className="font-medium text-foreground">
            {resolveNodeStatusSentence(inspect, workflowT)}
          </div>
          {inspect.durationMs !== null && inspect.durationMs !== undefined && (
            <div className="mt-1 font-mono text-[11px] text-muted-foreground">
              {workflowT("workflows.text.duration", { defaultValue: "Duration:" })}{" "}
              {formatDurationMs(inspect.durationMs)}
            </div>
          )}
        </div>
      )}

      {inspect?.faultMessage && (
        <div className="flex items-start gap-2 rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-xs text-destructive">
          <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" />
          <span className="break-words">{inspect.faultMessage}</span>
        </div>
      )}

      <WaitingActionsCard actions={inspect?.waitingActions ?? []} onSelectEdge={onSelectEdge} />

      {hasConfiguredSubflows && onOpenSubflow && (
        <StudioNodeSubflowsCard
          node={node}
          descriptor={node.data.descriptor}
          onOpenSubflow={onOpenSubflow}
        />
      )}

      <TechnicalNodeTelemetry node={node} executions={executions} isLoading={isLoadingExecutions} />
    </div>
  )
}

export interface InstanceFriendlyInspectorProps {
  instance: WorkflowInstanceModel
  summary: WorkflowExecutionSummary
  selectedNode: ElsaCanvasNode | null
  executions: ActivityExecutionRecord[]
  variables: ResolvedVariableModel[]
  isLoadingExecutions?: boolean
  onOpenSubflow?: (segment: SubflowPathSegment) => void
  onSelectEdge?: (edgeId: string) => void
  onClose?: () => void
}

export function InstanceFriendlyInspector(props: Readonly<InstanceFriendlyInspectorProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const {
    instance,
    summary,
    selectedNode,
    executions,
    variables,
    isLoadingExecutions,
    onOpenSubflow,
    onSelectEdge,
    onClose,
  } = props
  const inspect = selectedNode?.data.inspectMeta

  return (
    <div className="flex h-full min-h-0 flex-col bg-background">
      <div className="flex items-center justify-between gap-2 border-b px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate text-sm font-semibold">
            {selectedNode ? selectedNode.data.label : workflowT("workflows.text.run_summary")}
          </span>
          {inspect && <InspectStatusPill status={inspect.status} compact />}
        </div>
        {onClose && (
          <Button
            type="button"
            variant="ghost"
            size="icon-xs"
            title={workflowT("workflows.text.close_details", { defaultValue: "Close details" })}
            onClick={onClose}
          >
            <XIcon className="size-3.5" />
          </Button>
        )}
      </div>

      <ScrollArea className="min-h-0 flex-1 overflow-y-auto">
        {selectedNode ? (
          <SelectedNodeFriendlyBody
            node={selectedNode}
            executions={executions}
            isLoadingExecutions={isLoadingExecutions}
            onOpenSubflow={onOpenSubflow}
            onSelectEdge={onSelectEdge}
          />
        ) : (
          <RunOverviewSection
            instance={instance}
            summary={summary}
            variables={variables}
            onSelectEdge={onSelectEdge}
          />
        )}
      </ScrollArea>
    </div>
  )
}
