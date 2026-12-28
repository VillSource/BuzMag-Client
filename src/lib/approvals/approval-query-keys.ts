import type { ApprovalQueryScope, ApprovalTaskStatusFilter } from "@/lib/approvals/approval-types"

export const approvalQueryKeys = {
  all: ["approvals"] as const,

  scope: (scope: ApprovalQueryScope) => ["approvals", scope.tenantId, scope.userId] as const,

  awaitingRoot: (scope: ApprovalQueryScope) =>
    ["approvals", scope.tenantId, scope.userId, "awaiting"] as const,

  awaiting: (scope: ApprovalQueryScope, pageNumber: number, pageSize: number) =>
    ["approvals", scope.tenantId, scope.userId, "awaiting", { pageNumber, pageSize }] as const,

  awaitingBadge: (scope: ApprovalQueryScope) =>
    ["approvals", scope.tenantId, scope.userId, "awaiting", "badge"] as const,

  myTasksRoot: (scope: ApprovalQueryScope) =>
    ["approvals", scope.tenantId, scope.userId, "my-tasks"] as const,

  myTasks: (
    scope: ApprovalQueryScope,
    params: {
      status: ApprovalTaskStatusFilter
      pageNumber: number
      pageSize: number
    }
  ) => ["approvals", scope.tenantId, scope.userId, "my-tasks", params] as const,

  userActionsRoot: (scope: ApprovalQueryScope) =>
    ["approvals", scope.tenantId, scope.userId, "user-actions"] as const,

  userActions: (scope: ApprovalQueryScope, instanceId: string) =>
    ["approvals", scope.tenantId, scope.userId, "user-actions", instanceId] as const,
}
