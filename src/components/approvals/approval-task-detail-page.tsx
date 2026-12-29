import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { AlertTriangleIcon, ArrowLeftIcon } from "lucide-react"
import { ApprovalDetailActionsBar } from "@/components/approvals/approval-detail-actions-bar"
import { ApprovalDocumentSnapshotCard } from "@/components/approvals/approval-document-snapshot-card"
import {
  ApprovalEmptyState,
  ApprovalErrorState,
  ApprovalListSkeleton,
} from "@/components/approvals/approval-list-states"
import {
  TaskDetailTopBar,
  TaskHeaderCard,
  TaskMetadataCard,
} from "@/components/approvals/approval-task-detail-sections"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { useApprovalTaskResolver } from "@/hooks/use-approval-queries"
import { useTenantUsersDirectory } from "@/hooks/use-chat-users"

export interface ApprovalTaskDetailPageProps {
  taskId: string
  assignmentId?: string
  fromList?: "awaiting" | "my-tasks"
}

export function ApprovalTaskDetailPage({
  taskId,
  assignmentId,
  fromList,
}: Readonly<ApprovalTaskDetailPageProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  const navigate = useNavigate()
  const { task, isLoading, isError, error, isRefetching, refetchTask } = useApprovalTaskResolver(
    taskId,
    assignmentId
  )
  const { getUserSummary } = useTenantUsersDirectory()

  const resolveUserName = React.useCallback(
    (userId: string | null | undefined) => (userId ? getUserSummary(userId).name : "—"),
    [getUserSummary]
  )

  const handleBack = React.useCallback(() => {
    void navigate({
      to: fromList === "my-tasks" ? "/approvals/my-tasks" : "/approvals/awaiting",
    })
  }, [fromList, navigate])

  const backLabel = workflowT(
    fromList === "my-tasks" ? "workflows.text.back_my_tasks" : "workflows.text.back_awaiting"
  )

  if (isLoading) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 sm:p-6">
        <ApprovalListSkeleton rows={4} />
      </div>
    )
  }

  if (isError || !task) {
    return (
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 sm:p-6">
        <Button type="button" size="sm" variant="ghost" className="self-start" onClick={handleBack}>
          <ArrowLeftIcon />
          {backLabel}
        </Button>
        {isError ? (
          <ApprovalErrorState error={error} onRetry={() => void refetchTask()} />
        ) : (
          <ApprovalEmptyState
            title={workflowT("workflows.text.task_not_found", { defaultValue: "Task not found" })}
            description={workflowT(
              "workflows.text.this_assignment_may_have_been_removed_or_it_belongs_to_another_user_or",
              {
                defaultValue:
                  "This assignment may have been removed, or it belongs to another user or tenant.",
              }
            )}
          />
        )}
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 p-4 sm:p-6">
      <TaskDetailTopBar
        task={task}
        backLabel={backLabel}
        isRefetching={isRefetching}
        onBack={handleBack}
        onRefresh={() => void refetchTask()}
        onOpenSource={(url) => void navigate({ to: url })}
        onOpenWorkflow={(instanceId) =>
          void navigate({
            to: "/workflows/running/$instanceId",
            params: { instanceId },
          })
        }
      />

      <TaskHeaderCard task={task} />

      {task.cancellationReason && (
        <Alert>
          <AlertTriangleIcon className="size-4" />
          <AlertTitle>
            {workflowT("workflows.text.cancellation_reason", {
              defaultValue: "Cancellation reason",
            })}
          </AlertTitle>
          <AlertDescription>{task.cancellationReason}</AlertDescription>
        </Alert>
      )}

      <ApprovalDetailActionsBar task={task} onRefreshTask={() => void refetchTask()} />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <ApprovalDocumentSnapshotCard documentSnapshot={task.documentSnapshot} />
        </div>
        <TaskMetadataCard task={task} resolveUserName={resolveUserName} />
      </div>
    </div>
  )
}
