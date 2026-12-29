import { useTranslation as useWorkflowTranslation } from "react-i18next"
import i18n from "@/lib/i18n"
import * as React from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { toast } from "@/components/ui/toast"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import {
  RunTestModalFooter,
  RunTestSuccessView,
  type RunResultSummary,
} from "@/components/workflows/studio/workflow-run-test-success"
import { isPlainObject } from "@/lib/workflows/elsa-flowchart-helpers"
import type { WorkflowRunRequestPayload } from "@/lib/workflows/workflow-types"

export interface WorkflowRunTestModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  definitionId: string
  workflowName?: string | null
  isPending?: boolean
  onRun: (payload: WorkflowRunRequestPayload) => Promise<string | null | void>
  onOpenRunning?: (instanceId: string | null) => void
}

function parseOptionalInputJson(inputJson: string): {
  valid: boolean
  value?: string
} {
  const trimmed = inputJson.trim()
  if (!trimmed) return { valid: true }
  try {
    const value: unknown = JSON.parse(trimmed)
    if (!isPlainObject(value)) throw new Error("Expected a JSON object.")
    return { valid: true, value: trimmed }
  } catch {
    toast.add({
      type: "error",
      title: i18n.t("workflows.text.invalid_input_json"),
      description: i18n.t("workflows.text.invalid_input_description"),
    })
    return { valid: false }
  }
}

function notifyRunSent(
  summary: RunResultSummary,
  onOpenRunning?: (instanceId: string | null) => void
) {
  const title = i18n.t(
    summary.mode === "dispatch"
      ? "workflows.text.workflow_dispatch_sent"
      : "workflows.text.workflow_run_sent"
  )
  toast.add({
    type: "success",
    title,
    description: summary.instanceId
      ? i18n.t("workflows.text.instance_id_value", { id: summary.instanceId })
      : undefined,
    timeout: 8000,
    actionProps: onOpenRunning
      ? {
          children: i18n.t("workflows.text.view_running"),
          onClick: () => onOpenRunning(summary.instanceId),
        }
      : undefined,
  })
}

function RunTestFormFields({
  mode,
  versionOptions,
  correlationId,
  inputJson,
  onChangeMode,
  onChangeVersion,
  onChangeCorrelationId,
  onChangeInputJson,
  onSubmit,
}: Readonly<{
  mode: "execute" | "dispatch"
  versionOptions: "Latest" | "Published"
  correlationId: string
  inputJson: string
  onChangeMode: (next: "execute" | "dispatch") => void
  onChangeVersion: (next: "Latest" | "Published") => void
  onChangeCorrelationId: (next: string) => void
  onChangeInputJson: (next: string) => void
  onSubmit: (event: React.SyntheticEvent) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <form id="workflow-run-test-form" onSubmit={onSubmit} className="flex flex-col gap-3.5">
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">
            {workflowT("workflows.text.execution_mode", { defaultValue: "Execution Mode" })}
          </Label>
          <Select
            value={mode}
            onValueChange={(v) => onChangeMode((v as "execute" | "dispatch") ?? "execute")}
          >
            <SelectTrigger className="w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="execute">
                {workflowT("workflows.text.execute_wait", { defaultValue: "Execute (Wait)" })}
              </SelectItem>
              <SelectItem value="dispatch">
                {workflowT("workflows.text.dispatch_async", { defaultValue: "Dispatch (Async)" })}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex flex-col gap-1.5">
          <Label className="text-xs">
            {workflowT("workflows.text.target_version", { defaultValue: "Target Version" })}
          </Label>
          <Select
            value={versionOptions}
            onValueChange={(v) => onChangeVersion((v as "Latest" | "Published") ?? "Latest")}
          >
            <SelectTrigger className="w-full text-xs">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="Latest">
                {workflowT("workflows.text.latest_incl_draft", {
                  defaultValue: "Latest (incl. Draft)",
                })}
              </SelectItem>
              <SelectItem value="Published">
                {workflowT("workflows.text.published_only", { defaultValue: "Published Only" })}
              </SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <Label className="text-xs">
          {workflowT("workflows.text.correlation_id_optional", {
            defaultValue: "Correlation ID (Optional)",
          })}
        </Label>
        <Input
          value={correlationId}
          placeholder="e.g. ORD-2026-0042"
          onChange={(e) => onChangeCorrelationId(e.target.value)}
          className="h-8 text-xs"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="workflow-run-test-input" className="text-xs">
          Input Payload JSON (Optional)
        </Label>
        <Textarea
          id="workflow-run-test-input"
          rows={5}
          value={inputJson}
          placeholder={"{\n  \n}"}
          onChange={(e) => onChangeInputJson(e.target.value)}
          className="font-mono text-xs"
        />
      </div>
    </form>
  )
}

export function WorkflowRunTestModal({
  open,
  onOpenChange,
  definitionId,
  workflowName,
  isPending,
  onRun,
  onOpenRunning,
}: Readonly<WorkflowRunTestModalProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const [mode, setMode] = React.useState<"execute" | "dispatch">("execute")
  const [versionOptions, setVersionOptions] = React.useState<"Latest" | "Published">("Latest")
  const [correlationId, setCorrelationId] = React.useState("")
  const [inputJson, setInputJson] = React.useState("")
  const [runResult, setRunResult] = React.useState<RunResultSummary | null>(null)

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) setRunResult(null)
    onOpenChange(nextOpen)
  }

  const handleGoToRunning = (instanceId: string | null) => {
    handleOpenChange(false)
    onOpenRunning?.(instanceId)
  }

  const handleSubmit = async (event: React.SyntheticEvent) => {
    event.preventDefault()
    const parsed = parseOptionalInputJson(inputJson)
    if (!parsed.valid) return
    const cleanCorrelationId = correlationId.trim() || undefined
    const newId = await onRun({
      definitionId,
      mode,
      versionOptions,
      correlationId: cleanCorrelationId,
      inputJson: parsed.value,
    })
    const summary: RunResultSummary = {
      instanceId: typeof newId === "string" && newId ? newId : null,
      mode,
      versionOptions,
      correlationId: cleanCorrelationId,
    }
    setRunResult(summary)
    notifyRunSent(summary, onOpenRunning ? handleGoToRunning : undefined)
  }

  return (
    <WorkflowResponsiveModal
      open={open}
      onOpenChange={handleOpenChange}
      title={workflowT("workflows.text.run_named", {
        name: workflowName || workflowT("workflows.text.workflow"),
      })}
      description={
        runResult
          ? workflowT("workflows.text.request_sent")
          : workflowT("workflows.text.run_test_description")
      }
      footer={
        <RunTestModalFooter
          hasResult={Boolean(runResult)}
          isPending={isPending}
          onClose={() => handleOpenChange(false)}
          onGoToRunning={
            runResult && onOpenRunning ? () => handleGoToRunning(runResult.instanceId) : undefined
          }
        />
      }
    >
      {runResult ? (
        <RunTestSuccessView result={runResult} onRunAgain={() => setRunResult(null)} />
      ) : (
        <RunTestFormFields
          mode={mode}
          versionOptions={versionOptions}
          correlationId={correlationId}
          inputJson={inputJson}
          onChangeMode={setMode}
          onChangeVersion={setVersionOptions}
          onChangeCorrelationId={setCorrelationId}
          onChangeInputJson={setInputJson}
          onSubmit={(e) => void handleSubmit(e)}
        />
      )}
    </WorkflowResponsiveModal>
  )
}
