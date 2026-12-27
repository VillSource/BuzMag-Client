import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { RefreshCwIcon } from "lucide-react"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { ApprovalTasksViewport } from "@/components/approvals/approval-tasks-viewport"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useMyApprovalTasksQuery } from "@/hooks/use-approval-queries"
import { useTenantUsersDirectory } from "@/hooks/use-chat-users"
import type { ApprovalTaskStatusFilter } from "@/lib/approvals/approval-types"

const STATUS_FILTERS: readonly {
  value: ApprovalTaskStatusFilter
  label: string
}[] = [
  { value: "all", label: "All" },
  { value: "Pending", label: "Pending" },
  { value: "Completed", label: "Completed" },
  { value: "Cancelled", label: "Cancelled" },
]

function isValidStatusFilter(value: unknown): value is ApprovalTaskStatusFilter {
  return value === "all" || value === "Pending" || value === "Completed" || value === "Cancelled"
}

export function MyTasksWorkspace() {
  const navigate = useNavigate()
  const [status, setStatus] = React.useState<ApprovalTaskStatusFilter>("all")
  const [pageNumber, setPageNumber] = React.useState(1)
  const [pageSize, setPageSize] = React.useState(20)

  const query = useMyApprovalTasksQuery({ status, pageNumber, pageSize })
  const { getUserSummary } = useTenantUsersDirectory()

  const resolveUserName = React.useCallback(
    (userId: string | null | undefined) => (userId ? getUserSummary(userId).name : "—"),
    [getUserSummary]
  )

  const handleStatusChange = React.useCallback((next: unknown) => {
    if (!isValidStatusFilter(next)) {
      return
    }
    setStatus(next)
    setPageNumber(1)
  }, [])

  const handleSelectTask = React.useCallback(
    (task: WorkflowTaskDto) => {
      void navigate({
        to: "/approvals/tasks/$taskId",
        params: { taskId: task.taskId },
        search: {
          from: "my-tasks",
          assignmentId: task.assignmentId ?? undefined,
        },
      })
    },
    [navigate]
  )

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-4 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h1 className="text-xl font-semibold tracking-tight">My Tasks</h1>
          <p className="text-sm text-muted-foreground">
            Track approval progress and history for documents you own or workflows you started.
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

      <Tabs value={status} onValueChange={handleStatusChange}>
        <TabsList>
          {STATUS_FILTERS.map((opt) => (
            <TabsTrigger key={opt.value} value={opt.value}>
              {opt.label}
            </TabsTrigger>
          ))}
        </TabsList>
      </Tabs>

      <ApprovalTasksViewport
        mode="my-tasks"
        data={query.data}
        pageNumber={pageNumber}
        pageSize={pageSize}
        isLoading={query.isLoading}
        isFetching={query.isFetching}
        isError={query.isError}
        error={query.error}
        emptyTitle="No tasks match this filter."
        emptyDescription="Try selecting a different status filter or check back after submitting a document."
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
