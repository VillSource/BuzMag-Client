import { useTranslation as useResumeTranslation } from "react-i18next"
import "@/lib/i18n"
import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ArrowRightIcon, ChevronDownIcon, ChevronUpIcon } from "lucide-react"
import type { ResolvedVariableModel } from "@/api/generated/types/ResolvedVariableModel"
import type { WorkflowInstanceModel } from "@/api/generated/types/WorkflowInstanceModel"
import { InspectStatusPill } from "@/components/workflows/canvas/elsa-inspect-node-parts"
import { extractPropertyEntries, isEmptyRecord } from "@/lib/workflows/elsa-instance-data-helpers"
import { computeInstanceDurationMs, formatDurationMs } from "@/lib/workflows/elsa-instance-parsers"
import type { WaitingActionSummary, WorkflowExecutionSummary } from "@/lib/workflows/workflow-types"

export function CollapsibleJsonBlock({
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
      <span className="text-[10px] font-semibold text-muted-foreground">{title}</span>
      <pre className="max-h-40 overflow-auto rounded-lg border bg-muted/40 p-2 font-mono text-[10px] leading-relaxed">
        {JSON.stringify(payload, null, 2)}
      </pre>
    </div>
  )
}

export function WaitingActionsCard({
  actions,
  onSelectEdge,
}: Readonly<{
  actions: WaitingActionSummary[]
  onSelectEdge?: (edgeId: string) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  if (actions.length === 0) return null
  return (
    <div className="flex flex-col gap-1.5 rounded-xl border border-sky-500/35 bg-sky-500/8 p-3">
      <span className="text-xs font-semibold text-sky-700 dark:text-sky-300">
        {_resumeT("workflows.text.resume_cc4a95e9dc", { defaultValue: "Waiting for action (" })}
        {actions.length})
      </span>
      {actions.map((act) => (
        <button
          key={act.id}
          type="button"
          onClick={() => act.edgeId && onSelectEdge?.(act.edgeId)}
          className="flex items-center justify-between gap-2 rounded-lg border border-sky-500/30 bg-background px-2.5 py-2 text-left text-xs transition-colors hover:border-sky-500"
        >
          <span className="truncate font-semibold">{act.label}</span>
          {act.targetState && (
            <span className="inline-flex shrink-0 items-center gap-1 text-[10px] text-muted-foreground">
              <ArrowRightIcon className="size-3" />
              {act.targetState}
            </span>
          )}
        </button>
      ))}
    </div>
  )
}

function VariablesListSection({ variables }: Readonly<{ variables: ResolvedVariableModel[] }>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const [hideEmptyVars, setHideEmptyVars] = React.useState(true)
  const visibleVars = hideEmptyVars
    ? variables.filter((v) => v.value !== null && v.value !== undefined && v.value !== "")
    : variables

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold">
          {_resumeT("workflows.text.resume_14d3a25d49", { defaultValue: "Workflow Data (" })}
          {visibleVars.length}/{variables.length})
        </span>
        {variables.length > 0 && (
          <button
            type="button"
            onClick={() => setHideEmptyVars((v) => !v)}
            className="text-[11px] font-medium text-primary hover:underline"
          >
            {workflowT(hideEmptyVars ? "workflows.text.show_empty" : "workflows.text.hide_empty")}
          </button>
        )}
      </div>
      {visibleVars.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {workflowT("workflows.text.no_populated_variables_yet", {
            defaultValue: "No populated variables yet.",
          })}
        </p>
      ) : (
        visibleVars.map((v, idx) => (
          <div key={v.id ?? v.name ?? idx} className="rounded-xl border bg-card p-2.5 text-xs">
            <div className="font-semibold">{v.name || v.id}</div>
            <pre className="mt-1 max-h-36 overflow-auto font-mono text-[11px] text-muted-foreground">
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
  )
}

function PropertiesListSection({ properties }: Readonly<{ properties: unknown }>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const [hideEmptyProps, setHideEmptyProps] = React.useState(true)
  const entries = React.useMemo(() => extractPropertyEntries(properties), [properties])
  const visibleProps = hideEmptyProps ? entries.filter(([, val]) => !isEmptyRecord(val)) : entries

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-semibold">
          {_resumeT("workflows.text.resume_d5b2ab75b8", { defaultValue: "Workflow Properties (" })}
          {visibleProps.length}/{entries.length})
        </span>
        {entries.length > 0 && (
          <button
            type="button"
            onClick={() => setHideEmptyProps((v) => !v)}
            className="text-[11px] font-medium text-primary hover:underline"
          >
            {workflowT(hideEmptyProps ? "workflows.text.show_empty" : "workflows.text.hide_empty")}
          </button>
        )}
      </div>
      {visibleProps.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          {workflowT("workflows.text.no_populated_workflow_properties_yet", {
            defaultValue: "No populated workflow properties yet.",
          })}
        </p>
      ) : (
        visibleProps.map(([key, val]) => (
          <div key={key} className="rounded-xl border bg-card p-2.5 text-xs">
            <div className="font-semibold">{key}</div>
            <pre className="mt-1 max-h-36 overflow-auto font-mono text-[11px] text-muted-foreground">
              {typeof val === "string" || typeof val === "number" || typeof val === "boolean"
                ? String(val)
                : JSON.stringify(val ?? null, null, 2)}
            </pre>
          </div>
        ))
      )}
    </div>
  )
}

export function RunOverviewSection({
  instance,
  summary,
  variables,
  onSelectEdge,
}: Readonly<{
  instance: WorkflowInstanceModel
  summary: WorkflowExecutionSummary
  variables: ResolvedVariableModel[]
  onSelectEdge?: (edgeId: string) => void
}>) {
  const { t: _resumeT } = useResumeTranslation()
  const { t: workflowT } = useWorkflowTranslation()
  const [showRawIo, setShowRawIo] = React.useState(false)
  const incidents = instance.workflowState?.incidents ?? []
  const totalDuration = computeInstanceDurationMs(instance.createdAt, instance.finishedAt)

  return (
    <div className="flex flex-col gap-3.5 p-3.5">
      <div className="flex flex-col gap-1.5 rounded-xl border bg-muted/20 p-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-semibold">{summary.headline}</span>
          <InspectStatusPill status={summary.status} compact />
        </div>
        <p className="text-xs text-muted-foreground">{summary.subtext}</p>
        <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground">
          <span>
            {_resumeT("workflows.text.resume_04866c75f7", { defaultValue: "Progress:" })}{" "}
            {summary.visitedCount}/{summary.totalCount}{" "}
            {workflowT(`workflows.text.${summary.unitLabel}`)}
          </span>
          <span className="font-mono">{formatDurationMs(totalDuration)}</span>
        </div>
      </div>

      <WaitingActionsCard actions={summary.waitingActions} onSelectEdge={onSelectEdge} />

      {incidents.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="text-xs font-semibold text-destructive">
            {_resumeT("workflows.text.resume_28349b7ed8", { defaultValue: "Errors (" })}
            {incidents.length})
          </span>
          {incidents.map((inc, idx) => (
            <div
              key={inc.activityId ?? idx}
              className="rounded-xl border border-destructive/40 bg-destructive/10 p-2.5 text-xs text-destructive"
            >
              <div className="font-semibold">{inc.activityType}</div>
              <p className="mt-1 break-words font-mono text-[11px]">{inc.message}</p>
            </div>
          ))}
        </div>
      )}

      <VariablesListSection variables={variables} />

      <PropertiesListSection properties={instance.workflowState?.properties} />

      <div className="rounded-xl border bg-muted/15">
        <button
          type="button"
          onClick={() => setShowRawIo((v) => !v)}
          className="flex w-full items-center justify-between px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
        >
          <span>
            {workflowT("workflows.text.raw_workflow_input_output", {
              defaultValue: "Raw Workflow Input & Output",
            })}
          </span>
          {showRawIo ? (
            <ChevronUpIcon className="size-3.5" />
          ) : (
            <ChevronDownIcon className="size-3.5" />
          )}
        </button>
        {showRawIo && (
          <div className="flex flex-col gap-2.5 border-t p-3">
            <CollapsibleJsonBlock
              title={workflowT("workflows.text.workflow_input", { defaultValue: "Workflow Input" })}
              payload={instance.workflowState?.input}
            />
            <CollapsibleJsonBlock
              title={workflowT("workflows.text.workflow_output", {
                defaultValue: "Workflow Output",
              })}
              payload={instance.workflowState?.output}
            />
          </div>
        )}
      </div>
    </div>
  )
}
