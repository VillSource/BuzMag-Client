import { ArrowLeftIcon, ExternalLinkIcon, RefreshCwIcon, WorkflowIcon } from "lucide-react"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import {
  ApprovalAssignmentStatusBadge,
  ApprovalBusinessStatusBadge,
  ApprovalDecisionBadge,
  ApprovalStatusBadge,
} from "@/components/approvals/approval-status-badges"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  formatApprovalTimestamp,
  getTaskDocumentReference,
  isSafeInternalSourceUrl,
  parseOpenReviewCount,
} from "@/lib/approvals/approval-snapshot-parsers"

function DetailRow({
  label,
  value,
  mono,
}: Readonly<{ label: string; value: string; mono?: boolean }>) {
  return (
    <div className="flex items-start justify-between gap-4 py-2 text-sm">
      <span className="shrink-0 text-muted-foreground">{label}</span>
      <span
        className={
          mono
            ? "break-all text-right font-mono text-xs text-foreground"
            : "text-right font-medium text-foreground"
        }
      >
        {value}
      </span>
    </div>
  )
}

export function TaskDetailTopBar({
  task,
  backLabel,
  isRefetching,
  onBack,
  onRefresh,
  onOpenSource,
  onOpenWorkflow,
}: Readonly<{
  task: WorkflowTaskDto
  backLabel: string
  isRefetching: boolean
  onBack: () => void
  onRefresh: () => void
  onOpenSource: (url: string) => void
  onOpenWorkflow: (instanceId: string) => void
}>) {
  const safeSourceUrl = isSafeInternalSourceUrl(task.sourceUrl) ? task.sourceUrl : null

  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Button type="button" size="sm" variant="ghost" onClick={onBack}>
        <ArrowLeftIcon />
        {backLabel}
      </Button>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={isRefetching}
          onClick={onRefresh}
        >
          <RefreshCwIcon className={isRefetching ? "animate-spin" : undefined} />
          Refresh
        </Button>

        {safeSourceUrl && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => onOpenSource(safeSourceUrl)}
          >
            <ExternalLinkIcon />
            Open source document
          </Button>
        )}

        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={() => onOpenWorkflow(task.instanceId)}
        >
          <WorkflowIcon />
          View workflow run
        </Button>
      </div>
    </div>
  )
}

export function TaskHeaderCard({ task }: Readonly<{ task: WorkflowTaskDto }>) {
  return (
    <div className="flex flex-col gap-2 rounded-lg border bg-card p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <ApprovalStatusBadge status={task.executionStatus} />
        <ApprovalAssignmentStatusBadge status={task.assignmentStatus} />
        <ApprovalBusinessStatusBadge status={task.businessStatus} />
        <ApprovalDecisionBadge actionTaken={task.actionTaken} />
        <Badge variant="secondary">{task.sourceName}</Badge>
        <Badge variant="outline">{task.objectType}</Badge>
      </div>
      <h1 className="text-xl font-semibold tracking-tight text-foreground">{task.title}</h1>
      <p className="font-mono text-xs text-muted-foreground">{getTaskDocumentReference(task)}</p>
      {task.message && <p className="pt-1 text-sm text-muted-foreground">{task.message}</p>}
    </div>
  )
}

export function TaskMetadataCard({
  task,
  resolveUserName,
}: Readonly<{
  task: WorkflowTaskDto
  resolveUserName: (userId: string | null | undefined) => string
}>) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-base">Assignment Details</CardTitle>
      </CardHeader>
      <CardContent className="divide-y">
        <DetailRow label="Owner" value={resolveUserName(task.ownerUserId)} />
        <DetailRow label="Initiator" value={resolveUserName(task.initiatorUserId)} />
        <DetailRow
          label="Assignee"
          value={task.assigneeUserId ? resolveUserName(task.assigneeUserId) : "Unassigned"}
        />
        {task.completedByUserId && (
          <DetailRow label="Completed By" value={resolveUserName(task.completedByUserId)} />
        )}
        <DetailRow label="Created" value={formatApprovalTimestamp(task.createdAtUtc)} />
        {task.closedAtUtc && (
          <DetailRow label="Closed" value={formatApprovalTimestamp(task.closedAtUtc)} />
        )}
        <DetailRow
          label="Open Reviews"
          value={String(parseOpenReviewCount(task.openReviewCount))}
        />
        <DetailRow label="Workflow Version" value={`v${task.workflowVersion}`} />
        <DetailRow label="Instance ID" value={task.instanceId} mono />
        {task.assignmentRefId && (
          <DetailRow label="Assignment ID" value={task.assignmentRefId} mono />
        )}
        <DetailRow label="Task ID" value={task.taskRefId} mono />
      </CardContent>
    </Card>
  )
}
