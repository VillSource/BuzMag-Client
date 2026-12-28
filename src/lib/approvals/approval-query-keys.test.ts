import { describe, expect, it } from "vitest"
import { approvalQueryKeys } from "@/lib/approvals/approval-query-keys"

describe("approvalQueryKeys (black-box)", () => {
  const scope = { tenantId: "t-1", userId: "u-1" }

  it("builds stable hierarchical query keys scoped by tenant and user", () => {
    expect(approvalQueryKeys.all).toEqual(["approvals"])
    expect(approvalQueryKeys.scope(scope)).toEqual(["approvals", "t-1", "u-1"])
    expect(approvalQueryKeys.awaitingRoot(scope)).toEqual(["approvals", "t-1", "u-1", "awaiting"])
    expect(approvalQueryKeys.awaiting(scope, 2, 25)).toEqual([
      "approvals",
      "t-1",
      "u-1",
      "awaiting",
      { pageNumber: 2, pageSize: 25 },
    ])
    expect(approvalQueryKeys.awaitingBadge(scope)).toEqual([
      "approvals",
      "t-1",
      "u-1",
      "awaiting",
      "badge",
    ])
    expect(approvalQueryKeys.myTasksRoot(scope)).toEqual(["approvals", "t-1", "u-1", "my-tasks"])
    expect(
      approvalQueryKeys.myTasks(scope, { status: "Running", pageNumber: 1, pageSize: 10 })
    ).toEqual([
      "approvals",
      "t-1",
      "u-1",
      "my-tasks",
      { status: "Running", pageNumber: 1, pageSize: 10 },
    ])
    expect(approvalQueryKeys.userActionsRoot(scope)).toEqual([
      "approvals",
      "t-1",
      "u-1",
      "user-actions",
    ])
    expect(approvalQueryKeys.userActions(scope, "inst-9")).toEqual([
      "approvals",
      "t-1",
      "u-1",
      "user-actions",
      "inst-9",
    ])
  })
})
