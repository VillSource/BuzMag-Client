import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
  const { t } = useTranslation()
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
            <h1 className="text-xl font-semibold tracking-tight">{t("approvals.awaitingTitle")}</h1>
            {totalCount > 0 && <Badge variant="secondary">{totalCount.toLocaleString()}</Badge>}
          </div>
          <p className="text-sm text-muted-foreground">{t("approvals.awaitingDescription")}</p>
        </div>

        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={query.isRefetching}
          onClick={() => void query.refetch()}
        >
          <RefreshCwIcon className={query.isRefetching ? "animate-spin" : undefined} />
          {t("approvals.refresh")}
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
        emptyTitle={t("approvals.awaitingEmptyTitle")}
        emptyDescription={t("approvals.awaitingEmptyDescription")}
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
