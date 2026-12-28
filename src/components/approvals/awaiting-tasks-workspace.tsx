import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { RefreshCwIcon } from "lucide-react"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { ApprovalTasksViewport } from "@/components/approvals/approval-tasks-viewport"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { useAwaitingApprovalTasksQuery } from "@/hooks/use-approval-queries"
import { useTenantUsersDirectory } from "@/hooks/use-chat-users"

export function AwaitingTasksWorkspace() {
  const navigate = useNavigate()
  const [pageNumber, setPageNumber] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(20)

  const query = useAwaitingApprovalTasksQuery({ pageNumber, pageSize })
  const { getUserSummary } = useTenantUsersDirectory()

  const resolveUserName = React.useCallback(
    (userId: string | null | undefined) => (userId ? getUserSummary(userId).name : "—"),
    [getUserSummary]
  )

  const handleSelectTask = React.useCallback(
    (task: WorkflowTaskDto) => {
      void navigate({
        to: "/approvals/tasks/$taskId",
        params: { taskId: task.taskRefId },
        search: {
          from: "awaiting",
          assignmentId: task.assignmentRefId ?? undefined,
        },
      })
    },
    [navigate]
  )

  const totalCount = query.data?.totalCount ?? 0

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-semibold tracking-tight">Awaiting My Action</h1>
            {totalCount > 0 && <Badge variant="secondary">{totalCount.toLocaleString()}</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">
            Pending document assignments waiting for your review and decision.
          </p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={query.isRefetching}
          onClick={() => void query.refetch()}
        >
          <RefreshCwIcon className={query.isRefetching ? "animate-spin" : undefined} />
          Refresh
        </Button>
      </div>

      <ApprovalTasksViewport
        mode="awaiting"
        data={query.data}
        pageNumber={pageNumber}
        pageSize={pageSize}
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        isError={query.isError}
        error={query.error}
        emptyTitle="Nothing is waiting for your action"
        emptyDescription="New assignments will appear here automatically when a workflow requests your decision."
        resolveUserName={resolveUserName}
        onRetry={() => void query.refetch()}
        onSelectTask={handleSelectTask}
        onPageChange={setPageNumber}
        onPageSizeChange={(nextSize) => {
          setPageSize(nextSize)
          setPageNumber(1)
        }}
      />
    </div>
  )
}
