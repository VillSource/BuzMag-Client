import { useTranslation as useWorkflowTranslation } from "react-i18next"
import i18n from "@/lib/i18n"
import * as React from "react"
import { toast } from "@/components/ui/toast"
import { WorkflowResponsiveModal } from "@/components/workflows/shared/workflow-responsive-modal"
import { RunTestFormFields } from "@/components/workflows/studio/workflow-run-test-form"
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
