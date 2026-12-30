import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { ArrowRightIcon, CheckCircle2Icon, PlayIcon } from "lucide-react"
import { Button } from "@/components/ui/button"

export interface RunResultSummary {
  instanceId: string | null
  mode: "execute" | "dispatch"
  versionOptions: "Latest" | "Published"
  correlationId?: string
}

export function RunTestModalFooter({
  hasResult,
  isPending,
  onClose,
  onGoToRunning,
}: Readonly<{
  hasResult: boolean
  isPending?: boolean
  onClose: () => void
  onGoToRunning?: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  if (hasResult) {
    return (
      <>
        <Button type="button" variant="outline" onClick={onClose}>
          {workflowT("workflowsUi.studio.runTest.close")}
        </Button>
        {onGoToRunning && (
          <Button type="button" onClick={onGoToRunning}>
            {workflowT("workflowsUi.studio.runTest.goToRunning")}
            <ArrowRightIcon className="size-3.5" />
          </Button>
        )}
      </>
    )
  }
  return (
    <>
      <Button type="button" variant="outline" disabled={isPending} onClick={onClose}>
        {workflowT("workflows.text.cancel", { defaultValue: "Cancel" })}
      </Button>
      <Button type="submit" form="workflow-run-test-form" disabled={isPending}>
        <PlayIcon className="size-3.5" />
        {workflowT(isPending ? "workflows.text.starting" : "workflows.text.start_execution")}
      </Button>
    </>
  )
}

export function RunTestSuccessView({
  result,
  onRunAgain,
}: Readonly<{
  result: RunResultSummary
  onRunAgain: () => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-emerald-500/30 bg-emerald-500/5 p-4">
      <div className="flex items-start gap-2.5">
        <CheckCircle2Icon className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-medium text-foreground">
            {result.mode === "dispatch"
              ? workflowT("workflows.text.workflow_dispatch_sent")
              : workflowT("workflows.text.workflow_execution_sent")}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">
            {workflowT("workflowsUi.studio.runTest.successDescription")}
          </p>
        </div>
      </div>

      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 rounded-md border bg-background/80 p-3 text-xs">
        <dt className="text-muted-foreground">
          {workflowT("workflows.text.mode", { defaultValue: "Mode" })}
        </dt>
        <dd className="font-medium">
          {workflowT(
            result.mode === "dispatch"
              ? "workflows.text.dispatch_async"
              : "workflows.text.execute_wait"
          )}
        </dd>
        <dt className="text-muted-foreground">
          {workflowT("workflows.text.version", { defaultValue: "Version" })}
        </dt>
        <dd className="font-medium">{result.versionOptions}</dd>
        {result.correlationId && (
          <>
            <dt className="text-muted-foreground">
              {workflowT("workflows.text.correlation_id", { defaultValue: "Correlation ID" })}
            </dt>
            <dd className="truncate font-mono">{result.correlationId}</dd>
          </>
        )}
        {result.instanceId && (
          <>
            <dt className="text-muted-foreground">
              {workflowT("workflows.text.instance_id", { defaultValue: "Instance ID" })}
            </dt>
            <dd className="truncate font-mono">{result.instanceId}</dd>
          </>
        )}
      </dl>

      <div className="flex justify-end">
        <Button type="button" variant="ghost" size="sm" onClick={onRunAgain}>
          <PlayIcon className="size-3.5" />
          {workflowT("workflowsUi.studio.runTest.runAgain")}
        </Button>
      </div>
    </div>
  )
}
