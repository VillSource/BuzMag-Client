import * as React from "react"
import { useQuery, useQueryClient } from "@tanstack/react-query"
import { listMyWorkflowTasks } from "@/api/generated/clients/workflows/listMyWorkflowTasks"
import { listWorkflowTasksAwaitingMyAction } from "@/api/generated/clients/workflows/listWorkflowTasksAwaitingMyAction"
import { listWorkflowUserActions } from "@/api/generated/clients/workflows/listWorkflowUserActions"
import type { PagedResponseOfWorkflowTaskDto } from "@/api/generated/types/PagedResponseOfWorkflowTaskDto"
import type { WorkflowTaskDto } from "@/api/generated/types/WorkflowTaskDto"
import { useApprovalScope } from "@/hooks/use-approval-scope"
import {
  classifyApprovalActionError,
  normalizeEligibleActions,
} from "@/lib/approvals/approval-api-parsers"
import { approvalQueryKeys } from "@/lib/approvals/approval-query-keys"
import type { ApprovalTaskStatusFilter } from "@/lib/approvals/approval-types"

function shouldRetryApprovalQuery(failureCount: number, error: unknown): boolean {
  const classified = classifyApprovalActionError(error)
  if (
    classified.kind === "unauthorized" ||
    classified.kind === "forbidden" ||
    classified.kind === "validation"
  ) {
    return false
  }
  return failureCount < 1
}

export function useAwaitingApprovalTasksQuery(options: {
  pageNumber: number
  pageSize: number
  enabled?: boolean
}) {
  const { pageNumber, pageSize, enabled = true } = options
  const { scope, isReady } = useApprovalScope()

  return useQuery({
    queryKey: approvalQueryKeys.awaiting(scope, pageNumber, pageSize),
    queryFn: () =>
      listWorkflowTasksAwaitingMyAction({
        query: { pageNumber, pageSize },
        throwOnError: true,
      }).unwrap(),
    enabled: isReady && enabled,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: shouldRetryApprovalQuery,
  })
}

export function useAwaitingApprovalCountQuery(enabled = true) {
  const { scope, isReady } = useApprovalScope()

  return useQuery({
    queryKey: approvalQueryKeys.awaitingBadge(scope),
    queryFn: async () => {
      const data = await listWorkflowTasksAwaitingMyAction({
        query: { pageNumber: 1, pageSize: 1 },
        throwOnError: true,
      }).unwrap()
      return data.totalCount
    },
    enabled: isReady && enabled,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    staleTime: 30_000,
    retry: false,
  })
}

export function useMyApprovalTasksQuery(options: {
  status: ApprovalTaskStatusFilter
  pageNumber: number
  pageSize: number
  enabled?: boolean
}) {
  const { status, pageNumber, pageSize, enabled = true } = options
  const { scope, isReady } = useApprovalScope()

  return useQuery({
    queryKey: approvalQueryKeys.myTasks(scope, { status, pageNumber, pageSize }),
    queryFn: () =>
      listMyWorkflowTasks({
        query: {
          pageNumber,
          pageSize,
          ...(status === "all" ? {} : { status }),
        },
        throwOnError: true,
      }).unwrap(),
    enabled: isReady && enabled,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: shouldRetryApprovalQuery,
  })
}

export function useApprovalUserActionsQuery(instanceId: string | null | undefined, enabled = true) {
  const { scope, isReady } = useApprovalScope()
  const resolvedId = instanceId?.trim() ?? ""

  return useQuery({
    queryKey: approvalQueryKeys.userActions(scope, resolvedId),
    queryFn: () =>
      listWorkflowUserActions({
        path: { instanceId: resolvedId },
        throwOnError: true,
      }).unwrap(),
    enabled: isReady && enabled && resolvedId.length > 0,
    select: normalizeEligibleActions,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    retry: shouldRetryApprovalQuery,
  })
}

function matchesTaskTarget(
  item: WorkflowTaskDto,
  taskRefId: string,
  assignmentRefId?: string
): boolean {
  if (assignmentRefId && item.assignmentRefId === assignmentRefId) {
    return true
  }
  return item.taskRefId === taskRefId && (!assignmentRefId || !item.assignmentRefId)
}

function findTaskInItems(
  items: readonly WorkflowTaskDto[] | undefined,
  taskRefId: string,
  assignmentRefId?: string
): WorkflowTaskDto | undefined {
  if (!items) {
    return undefined
  }
  return (
    items.find((item) => matchesTaskTarget(item, taskRefId, assignmentRefId)) ??
    items.find((item) => item.taskRefId === taskRefId)
  )
}

function findTaskInPagedCache(
  entries: readonly [unknown, PagedResponseOfWorkflowTaskDto | undefined][],
  taskId: string,
  assignmentId?: string
): WorkflowTaskDto | undefined {
  for (const [, page] of entries) {
    const match = findTaskInItems(page?.items, taskId, assignmentId)
    if (match) {
      return match
    }
  }
  return undefined
}

function findCachedTask(
  queryClient: ReturnType<typeof useQueryClient>,
  scope: ReturnType<typeof useApprovalScope>["scope"],
  taskId: string,
  assignmentId?: string
): WorkflowTaskDto | undefined {
  const awaitingPages = queryClient.getQueriesData<PagedResponseOfWorkflowTaskDto>({
    queryKey: approvalQueryKeys.awaitingRoot(scope),
  })
  const fromAwaiting = findTaskInPagedCache(awaitingPages, taskId, assignmentId)
  if (fromAwaiting) {
    return fromAwaiting
  }
  const myPages = queryClient.getQueriesData<PagedResponseOfWorkflowTaskDto>({
    queryKey: approvalQueryKeys.myTasksRoot(scope),
  })
  return findTaskInPagedCache(myPages, taskId, assignmentId)
}

function pickResolvedTask(
  candidates: readonly (WorkflowTaskDto | null | undefined)[]
): WorkflowTaskDto | null {
  return candidates.find((item): item is WorkflowTaskDto => Boolean(item)) ?? null
}

export function useApprovalTaskResolver(taskId: string, assignmentId?: string) {
  const queryClient = useQueryClient()
  const { scope, isReady } = useApprovalScope()

  const cachedTask = React.useMemo(
    () => findCachedTask(queryClient, scope, taskId, assignmentId),
    [assignmentId, queryClient, scope, taskId]
  )

  const awaitingFallback = useAwaitingApprovalTasksQuery({
    pageNumber: 1,
    pageSize: 50,
    enabled: isReady,
  })
  const myTasksFallback = useMyApprovalTasksQuery({
    status: "all",
    pageNumber: 1,
    pageSize: 50,
    enabled: isReady,
  })

  const task = pickResolvedTask([
    findTaskInItems(awaitingFallback.data?.items, taskId, assignmentId),
    findTaskInItems(myTasksFallback.data?.items, taskId, assignmentId),
    cachedTask,
  ])

  const refetchTask = React.useCallback(async () => {
    await Promise.all([awaitingFallback.refetch(), myTasksFallback.refetch()])
  }, [awaitingFallback, myTasksFallback])

  const missingTask = task === null
  return {
    task,
    isLoading: missingTask && (awaitingFallback.isLoading || myTasksFallback.isLoading),
    isError: missingTask && awaitingFallback.isError && myTasksFallback.isError,
    error: awaitingFallback.error ?? myTasksFallback.error,
    isRefetching: awaitingFallback.isRefetching || myTasksFallback.isRefetching,
    refetchTask,
  }
}
