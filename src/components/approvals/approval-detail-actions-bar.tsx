import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import {
  AlertCircleIcon,
  CheckIcon,
  LockIcon,
  RefreshCwIcon,
  RotateCcwIcon,
  XIcon,
} from "lucide-react"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { ApprovalActionConfirmModal } from "@/components/approvals/approval-action-confirm-modal"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useTriggerApprovalActionMutation } from "@/hooks/use-approval-mutations"
import { useApprovalUserActionsQuery } from "@/hooks/use-approval-queries"
import {
  classifyApprovalActionError,
  filterActionsForTask,
  formatActionDisplayLabel,
  inferActionButtonVariant,
} from "@/lib/approvals/approval-api-parsers"
import {
  getTaskDocumentReference,
  isTaskActionable,
} from "@/lib/approvals/approval-snapshot-parsers"
import type { EligibleApprovalAction } from "@/lib/approvals/approval-types"
import { useAuth } from "@/lib/auth"

export interface ApprovalDetailActionsBarProps {
  task: WorkflowTaskDto
  onRefreshTask: () => void
}

function renderActionIcon(actionName: string) {
  const lower = actionName.toLowerCase()
  if (lower.includes("approve") || lower.includes("accept")) {
    return <CheckIcon className="size-4" />
  }
  if (lower.includes("reject") || lower.includes("deny") || lower.includes("decline")) {
    return <XIcon className="size-4" />
  }
  if (lower.includes("return") || lower.includes("revise")) {
    return <RotateCcwIcon className="size-4" />
  }
  return null
}

function ActionsErrorAlert({ error, onRetry }: Readonly<{ error: unknown; onRetry: () => void }>) {
  const { t: workflowT } = useWorkflowTranslation()
  const { signIn } = useAuth()
  const classified = classifyApprovalActionError(
    error,
    workflowT("workflows.text.unable_load_actions")
  )
  const isForbidden = classified.kind === "forbidden"

  return (
    <Alert variant={isForbidden ? "default" : "destructive"}>
      {isForbidden ? <LockIcon className="size-4" /> : <AlertCircleIcon className="size-4" />}
      <AlertTitle>
        {workflowT(
          isForbidden
            ? "workflows.text.actions_unavailable"
            : "workflows.text.could_not_load_actions"
        )}
      </AlertTitle>
      <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
        <span>{classified.message}</span>
        {classified.kind === "unauthorized" ? (
          <Button size="xs" onClick={() => void signIn()}>
            {workflowT("workflows.text.sign_in_again", { defaultValue: "Sign in again" })}
          </Button>
        ) : (
          <Button size="xs" variant="outline" onClick={onRetry}>
            <RefreshCwIcon className="size-3" />
            {workflowT("workflows.text.retry", { defaultValue: "Retry" })}
          </Button>
        )}
      </AlertDescription>
    </Alert>
  )
}

function ActionsEmptyNotice({
  isRefetching,
  onRefresh,
}: Readonly<{ isRefetching: boolean; onRefresh: () => void }>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border bg-muted/30 px-4 py-3 text-sm text-muted-foreground">
      <span>
        {workflowT(
          "workflows.text.no_decision_actions_are_currently_available_for_your_account_on_this_t",
          {
            defaultValue:
              "No decision actions are currently available for your account on this task.",
          }
        )}
      </span>
      <Button type="button" size="xs" variant="outline" disabled={isRefetching} onClick={onRefresh}>
        <RefreshCwIcon className="size-3" />
        {workflowT("workflows.text.check_again", { defaultValue: "Check again" })}
      </Button>
    </div>
  )
}

function useRefreshOnClosedActions(options: {
  actionsCount: number
  isSuccess: boolean
  isFetching: boolean
  onRefreshTask: () => void
}) {
  const { actionsCount, isSuccess, isFetching, onRefreshTask } = options
  const hadActionsRef = React.useRef(false)

  React.useEffect(() => {
    if (actionsCount > 0) {
      hadActionsRef.current = true
      return
    }
    if (hadActionsRef.current && isSuccess && !isFetching) {
      hadActionsRef.current = false
      onRefreshTask()
    }
  }, [actionsCount, isFetching, isSuccess, onRefreshTask])
}

function AvailableActionsCard({
  actions,
  isPending,
  onSelect,
}: Readonly<{
  actions: readonly EligibleApprovalAction[]
  isPending: boolean
  onSelect: (action: EligibleApprovalAction) => void
}>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border bg-card p-4">
      <div className="flex flex-col gap-0.5">
        <span className="text-sm font-medium text-foreground">
          {workflowT("workflows.text.available_actions", { defaultValue: "Available Actions" })}
        </span>
        <span className="text-xs text-muted-foreground">
          {workflowT("workflows.text.choose_a_decision_to_submit_for_this_workflow_assignment", {
            defaultValue: "Choose a decision to submit for this workflow assignment.",
          })}
        </span>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        {actions.map((item) => (
          <Button
            key={item.key}
            type="button"
            size="sm"
            variant={inferActionButtonVariant(item)}
            disabled={isPending}
            onClick={() => onSelect(item)}
          >
            {renderActionIcon(item.action)}
            {formatActionDisplayLabel(item)}
          </Button>
        ))}
      </div>
    </div>
  )
}

export function ApprovalDetailActionsBar({
  task,
  onRefreshTask,
}: Readonly<ApprovalDetailActionsBarProps>) {
  const [selectedAction, setSelectedAction] = React.useState<EligibleApprovalAction | null>(null)

  const isActionable = isTaskActionable(task)
  const actionsQuery = useApprovalUserActionsQuery(task.instanceId, isActionable)
  const triggerMutation = useTriggerApprovalActionMutation()
  const actions = React.useMemo(
    () => filterActionsForTask(actionsQuery.data ?? [], task.assignmentRefId),
    [actionsQuery.data, task.assignmentRefId]
  )

  useRefreshOnClosedActions({
    actionsCount: actions.length,
    isSuccess: actionsQuery.isSuccess,
    isFetching: actionsQuery.isFetching,
    onRefreshTask,
  })

  if (!isActionable) {
    return null
  }
  if (actionsQuery.isLoading) {
    return (
      <div className="flex flex-wrap items-center gap-2 rounded-lg border bg-card p-4">
        <Skeleton className="h-9 w-28" />
        <Skeleton className="h-9 w-28" />
      </div>
    )
  }
  if (actionsQuery.isError) {
    return (
      <ActionsErrorAlert error={actionsQuery.error} onRetry={() => void actionsQuery.refetch()} />
    )
  }
  if (actions.length === 0) {
    return (
      <ActionsEmptyNotice
        isRefetching={actionsQuery.isRefetching}
        onRefresh={() => {
          void actionsQuery.refetch()
          onRefreshTask()
        }}
      />
    )
  }

  const handleConfirm = (comment?: string) => {
    if (!selectedAction || triggerMutation.isPending) {
      return
    }
    triggerMutation.mutate(
      {
        instanceId: task.instanceId,
        action: selectedAction.action,
        assignmentRefId: selectedAction.assignmentRefId,
        comment,
      },
      {
        onSettled: () => {
          setSelectedAction(null)
          onRefreshTask()
        },
      }
    )
  }

  return (
    <>
      <AvailableActionsCard
        actions={actions}
        isPending={triggerMutation.isPending}
        onSelect={setSelectedAction}
      />

      <ApprovalActionConfirmModal
        key={selectedAction?.key ?? "none"}
        open={Boolean(selectedAction)}
        action={selectedAction}
        documentTitle={task.title}
        documentReference={getTaskDocumentReference(task)}
        isSubmitting={triggerMutation.isPending}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedAction(null)
          }
        }}
        onConfirm={handleConfirm}
      />
    </>
  )
}
