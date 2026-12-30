import { useTranslation as useWorkflowTranslation } from "react-i18next"
import "@/lib/i18n"
import { ChevronRightIcon } from "lucide-react"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import {
  ApprovalAssignmentStatusBadge,
  ApprovalBusinessStatusBadge,
  ApprovalDecisionBadge,
  ApprovalStatusBadge,
} from "@/components/approvals/approval-status-badges"
import { Badge } from "@/components/ui/badge"
import {
  formatApprovalTimestamp,
  getTaskDocumentReference,
  getTaskRowKey,
} from "@/lib/approvals/approval-snapshot-parsers"

export interface ApprovalTasksMobileListProps {
  tasks: readonly WorkflowTaskDto[]
  mode: "awaiting" | "my-tasks"
  resolveUserName: (userId: string | null | undefined) => string
  onSelectTask: (task: WorkflowTaskDto) => void
}

function resolveMobilePersonDisplay(
  task: WorkflowTaskDto,
  mode: "awaiting" | "my-tasks",
  resolveUserName: (userId: string | null | undefined) => string
): string | undefined {
  if (mode === "awaiting") {
    return resolveUserName(task.ownerUserId)
  }
  return task.assigneeUserId ? resolveUserName(task.assigneeUserId) : undefined
}

export function ApprovalTasksMobileList({
  tasks,
  mode,
  resolveUserName,
  onSelectTask,
}: Readonly<ApprovalTasksMobileListProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="flex flex-col gap-2.5 md:hidden">
      {tasks.map((task) => {
        const ref = getTaskDocumentReference(task)
        const personLabel = workflowT(
          mode === "awaiting" ? "workflows.text.owner" : "workflows.text.assignee"
        )
        const personDisplay =
          resolveMobilePersonDisplay(task, mode, resolveUserName) ??
          workflowT("workflows.text.unassigned")

        return (
          <button
            key={getTaskRowKey(task)}
            type="button"
            onClick={() => onSelectTask(task)}
            className="flex w-full flex-col gap-2 rounded-lg border bg-card p-3.5 text-left transition-colors hover:bg-accent/40 active:bg-accent/60"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-foreground">{task.title}</p>
                <p className="truncate font-mono text-xs text-muted-foreground">{ref}</p>
              </div>
              <ChevronRightIcon className="mt-0.5 size-4 shrink-0 text-muted-foreground" />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              {mode === "awaiting" && task.assignmentStatus ? (
                <ApprovalAssignmentStatusBadge status={task.assignmentStatus} />
              ) : (
                <ApprovalStatusBadge status={task.executionStatus} />
              )}
              <ApprovalBusinessStatusBadge status={task.businessStatus} />
              <ApprovalDecisionBadge actionTaken={task.actionTaken} />
              <Badge variant="secondary" className="text-xs">
                {task.sourceName}
              </Badge>
            </div>

            {task.cancellationReason && (
              <p className="line-clamp-2 text-xs text-muted-foreground">
                {task.cancellationReason}
              </p>
            )}

            <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
              <span className="truncate">
                {personLabel}: {personDisplay}
              </span>
              <span className="shrink-0">{formatApprovalTimestamp(task.createdAtUtc)}</span>
            </div>
          </button>
        )
      })}
    </div>
  )
}
