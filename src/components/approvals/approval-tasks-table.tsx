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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import {
  formatApprovalTimestamp,
  getTaskDocumentReference,
  getTaskRowKey,
} from "@/lib/approvals/approval-snapshot-parsers"

export interface ApprovalTasksTableProps {
  tasks: readonly WorkflowTaskDto[]
  mode: "awaiting" | "my-tasks"
  resolveUserName: (userId: string | null | undefined) => string
  onSelectTask: (task: WorkflowTaskDto) => void
}

function resolveRowPersonDisplay(
  task: WorkflowTaskDto,
  mode: "awaiting" | "my-tasks",
  resolveUserName: (userId: string | null | undefined) => string
): string | undefined {
  if (mode === "awaiting") {
    return resolveUserName(task.ownerUserId)
  }
  return task.assigneeUserId ? resolveUserName(task.assigneeUserId) : undefined
}

export function ApprovalTasksTable({
  tasks,
  mode,
  resolveUserName,
  onSelectTask,
}: Readonly<ApprovalTasksTableProps>) {
  const { t: workflowT } = useWorkflowTranslation()
  return (
    <div className="hidden overflow-hidden rounded-lg border bg-card md:block">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>
              {workflowT("workflows.text.document", { defaultValue: "Document" })}
            </TableHead>
            <TableHead>{workflowT("workflows.text.source", { defaultValue: "Source" })}</TableHead>
            <TableHead>
              {workflowT(mode === "awaiting" ? "workflows.text.owner" : "workflows.text.assignee")}
            </TableHead>
            <TableHead>
              {workflowT("workflows.text.status_decision", { defaultValue: "Status & Decision" })}
            </TableHead>
            <TableHead>
              {workflowT("workflows.text.created", { defaultValue: "Created" })}
            </TableHead>
            {mode === "my-tasks" && (
              <TableHead>
                {workflowT("workflows.text.closed", { defaultValue: "Closed" })}
              </TableHead>
            )}
            <TableHead className="w-8" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {tasks.map((task) => {
            const ref = getTaskDocumentReference(task)
            const personDisplay =
              resolveRowPersonDisplay(task, mode, resolveUserName) ??
              workflowT("workflows.text.unassigned")
            return (
              <TableRow
                key={getTaskRowKey(task)}
                tabIndex={0}
                onClick={() => onSelectTask(task)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault()
                    onSelectTask(task)
                  }
                }}
                className="cursor-pointer hover:bg-muted/50 focus-visible:bg-muted/50"
              >
                <TableCell className="max-w-xs">
                  <div className="flex flex-col gap-0.5">
                    <span className="truncate font-medium text-foreground">{task.title}</span>
                    <span className="truncate font-mono text-xs text-muted-foreground">{ref}</span>
                  </div>
                </TableCell>
                <TableCell>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Badge variant="secondary" className="text-xs">
                      {task.sourceName}
                    </Badge>
                    <span className="text-xs text-muted-foreground">{task.objectType}</span>
                  </div>
                </TableCell>
                <TableCell className="text-sm text-muted-foreground">{personDisplay}</TableCell>
                <TableCell>
                  <div className="flex flex-col items-start gap-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      {mode === "awaiting" && task.assignmentStatus ? (
                        <ApprovalAssignmentStatusBadge status={task.assignmentStatus} />
                      ) : (
                        <ApprovalStatusBadge status={task.executionStatus} />
                      )}
                      <ApprovalBusinessStatusBadge status={task.businessStatus} />
                      <ApprovalDecisionBadge actionTaken={task.actionTaken} />
                    </div>
                    {task.cancellationReason && (
                      <span className="line-clamp-1 text-xs text-muted-foreground">
                        {task.cancellationReason}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                  {formatApprovalTimestamp(task.createdAtUtc)}
                </TableCell>
                {mode === "my-tasks" && (
                  <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                    {formatApprovalTimestamp(task.closedAtUtc)}
                  </TableCell>
                )}
                <TableCell className="text-right text-muted-foreground">
                  <ChevronRightIcon className="size-4" />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
