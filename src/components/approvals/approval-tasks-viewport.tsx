import type { PagedResponseOfWorkflowTaskDto } from "@/api/generated/types/PagedResponseOfWorkflowTaskDto"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import {
  ApprovalEmptyState,
  ApprovalErrorState,
  ApprovalListSkeleton,
  ApprovalPaginationBar,
} from "@/components/approvals/approval-list-states"
import { ApprovalTasksMobileList } from "@/components/approvals/approval-tasks-mobile-list"
import { ApprovalTasksTable } from "@/components/approvals/approval-tasks-table"

export interface ApprovalTasksViewportProps {
  mode: "awaiting" | "my-tasks"
  data: PagedResponseOfWorkflowTaskDto | undefined
  pageNumber: number
  pageSize: number
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  error: unknown
  emptyTitle: string
  emptyDescription: string
  resolveUserName: (userId: string | null | undefined) => string
  onRetry: () => void
  onSelectTask: (task: WorkflowTaskDto) => void
  onPageChange: (page: number) => void
  onPageSizeChange: (size: number) => void
}

function resolvePaginationMeta(
  data: PagedResponseOfWorkflowTaskDto | undefined,
  fallbackPage: number,
  fallbackSize: number
) {
  if (!data) {
    return {
      pageNumber: fallbackPage,
      pageSize: fallbackSize,
      totalCount: 0,
      totalPages: 1,
      hasPrevious: false,
      hasNext: false,
    }
  }
  return {
    pageNumber: data.pageNumber,
    pageSize: data.pageSize,
    totalCount: data.totalCount,
    totalPages: data.totalPages,
    hasPrevious: data.hasPrevious,
    hasNext: data.hasNext,
  }
}

export function ApprovalTasksViewport({
  mode,
  data,
  pageNumber,
  pageSize,
  isLoading,
  isFetching,
  isError,
  error,
  emptyTitle,
  emptyDescription,
  resolveUserName,
  onRetry,
  onSelectTask,
  onPageChange,
  onPageSizeChange,
}: Readonly<ApprovalTasksViewportProps>) {
  if (isLoading) {
    return <ApprovalListSkeleton />
  }
  if (isError) {
    return <ApprovalErrorState error={error} onRetry={onRetry} />
  }
  const items = data?.items ?? []
  if (items.length === 0) {
    return <ApprovalEmptyState title={emptyTitle} description={emptyDescription} />
  }

  const pagination = resolvePaginationMeta(data, pageNumber, pageSize)

  return (
    <>
      <ApprovalTasksTable
        tasks={items}
        mode={mode}
        resolveUserName={resolveUserName}
        onSelectTask={onSelectTask}
      />
      <ApprovalTasksMobileList
        tasks={items}
        mode={mode}
        resolveUserName={resolveUserName}
        onSelectTask={onSelectTask}
      />
      <ApprovalPaginationBar
        pageNumber={pagination.pageNumber}
        pageSize={pagination.pageSize}
        totalCount={pagination.totalCount}
        totalPages={pagination.totalPages}
        hasPrevious={pagination.hasPrevious}
        hasNext={pagination.hasNext}
        isLoading={isFetching}
        onPageChange={onPageChange}
        onPageSizeChange={onPageSizeChange}
      />
    </>
  )
}
