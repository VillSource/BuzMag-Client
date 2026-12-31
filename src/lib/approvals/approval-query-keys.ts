import type { ApprovalFilters, ApprovalQueryScope } from "./approval-types"

const scope = ({ tenantId, userId }: ApprovalQueryScope) => ["approvals", tenantId, userId] as const

export const approvalQueryKeys = {
  all: ["approvals"] as const,
  scope,
  list: (owner: ApprovalQueryScope, filters: ApprovalFilters) =>
    [...scope(owner), "list", filters] as const,
  counts: (owner: ApprovalQueryScope) => [...scope(owner), "counts"] as const,
  document: (owner: ApprovalQueryScope, id: string) => [...scope(owner), "document", id] as const,
}
