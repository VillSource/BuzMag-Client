// @vitest-environment jsdom
import { act, cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { approvalQueryKeys } from "@/lib/approvals/approval-query-keys"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useApprovalScopeMock, listAwaitingMock, listMyTasksMock, listUserActionsMock } = vi.hoisted(
  () => ({
    useApprovalScopeMock: vi.fn(),
    listAwaitingMock: vi.fn(),
    listMyTasksMock: vi.fn(),
    listUserActionsMock: vi.fn(),
  })
)

vi.mock("@/hooks/use-approval-scope", () => ({
  useApprovalScope: useApprovalScopeMock,
}))

vi.mock("@/api/generated/clients/workflows/listWorkflowTasksAwaitingMyAction", () => ({
  listWorkflowTasksAwaitingMyAction: (args: unknown) => ({ unwrap: () => listAwaitingMock(args) }),
}))

vi.mock("@/api/generated/clients/workflows/listMyWorkflowTasks", () => ({
  listMyWorkflowTasks: (args: unknown) => ({ unwrap: () => listMyTasksMock(args) }),
}))

vi.mock("@/api/generated/clients/workflows/listWorkflowUserActions", () => ({
  listWorkflowUserActions: (args: unknown) => ({ unwrap: () => listUserActionsMock(args) }),
}))

import {
  useApprovalTaskResolver,
  useApprovalUserActionsQuery,
  useAwaitingApprovalCountQuery,
  useAwaitingApprovalTasksQuery,
  useMyApprovalTasksQuery,
} from "@/hooks/use-approval-queries"

const scope = { tenantId: "t1", userId: "u1" }

describe("use-approval-queries", () => {
  beforeEach(() => {
    useApprovalScopeMock.mockReturnValue({ scope, isReady: true })
    listAwaitingMock.mockReset()
    listMyTasksMock.mockReset()
    listUserActionsMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("fetches awaiting tasks and count badge when ready", async () => {
    listAwaitingMock.mockResolvedValue({
      items: [{ taskRefId: "task-1" }],
      totalCount: 7,
    })

    const tasks = renderHook(() => useAwaitingApprovalTasksQuery({ pageNumber: 1, pageSize: 20 }), {
      wrapper: createQueryWrapper(),
    })
    const count = renderHook(() => useAwaitingApprovalCountQuery(), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => {
      expect(tasks.result.current.data?.items).toHaveLength(1)
      expect(count.result.current.data).toBe(7)
    })
    expect(listAwaitingMock).toHaveBeenCalledWith({
      query: { pageNumber: 1, pageSize: 20 },
      throwOnError: true,
    })
    expect(listAwaitingMock).toHaveBeenCalledWith({
      query: { pageNumber: 1, pageSize: 1 },
      throwOnError: true,
    })
  })

  it("disables queries when scope is not ready or instanceId is blank", () => {
    useApprovalScopeMock.mockReturnValue({ scope, isReady: false })
    const awaiting = renderHook(
      () => useAwaitingApprovalTasksQuery({ pageNumber: 1, pageSize: 10 }),
      { wrapper: createQueryWrapper() }
    )
    expect(awaiting.result.current.fetchStatus).toBe("idle")

    useApprovalScopeMock.mockReturnValue({ scope, isReady: true })
    const actions = renderHook(() => useApprovalUserActionsQuery("   "), {
      wrapper: createQueryWrapper(),
    })
    expect(actions.result.current.fetchStatus).toBe("idle")
    expect(listAwaitingMock).not.toHaveBeenCalled()
    expect(listUserActionsMock).not.toHaveBeenCalled()
  })

  it("omits status filter for 'all', passes specific status, and normalizes user actions", async () => {
    listMyTasksMock.mockResolvedValue({ items: [], totalCount: 0 })
    listUserActionsMock.mockResolvedValue([{ name: "Approve" }])

    const allTasks = renderHook(
      () => useMyApprovalTasksQuery({ status: "all", pageNumber: 2, pageSize: 15 }),
      { wrapper: createQueryWrapper() }
    )
    const openTasks = renderHook(
      () => useMyApprovalTasksQuery({ status: "Pending", pageNumber: 1, pageSize: 10 }),
      { wrapper: createQueryWrapper() }
    )
    const userActions = renderHook(() => useApprovalUserActionsQuery(" inst-1 "), {
      wrapper: createQueryWrapper(),
    })

    await waitFor(() => {
      expect(allTasks.result.current.isSuccess).toBe(true)
      expect(openTasks.result.current.isSuccess).toBe(true)
      expect(userActions.result.current.isSuccess).toBe(true)
    })

    expect(listMyTasksMock).toHaveBeenCalledWith({
      query: { pageNumber: 2, pageSize: 15 },
      throwOnError: true,
    })
    expect(listMyTasksMock).toHaveBeenCalledWith({
      query: { pageNumber: 1, pageSize: 10, status: "Pending" },
      throwOnError: true,
    })
    expect(listUserActionsMock).toHaveBeenCalledWith({
      path: { instanceId: "inst-1" },
      throwOnError: true,
    })
  })

  it("does not retry unauthorized/forbidden/validation errors and retries transient errors once", async () => {
    listAwaitingMock.mockRejectedValue({ status: 403, title: "Forbidden" })
    const forbidden = renderHook(
      () => useAwaitingApprovalTasksQuery({ pageNumber: 1, pageSize: 10 }),
      { wrapper: createQueryWrapper() }
    )
    await waitFor(() => {
      expect(forbidden.result.current.isError).toBe(true)
    })
    expect(listAwaitingMock).toHaveBeenCalledTimes(1)

    listAwaitingMock.mockReset()
    listAwaitingMock
      .mockRejectedValueOnce(new Error("Temporary 503"))
      .mockResolvedValueOnce({ items: [], totalCount: 0 })

    const transient = renderHook(
      () => useAwaitingApprovalTasksQuery({ pageNumber: 1, pageSize: 10 }),
      { wrapper: createQueryWrapper() }
    )
    await waitFor(
      () => {
        expect(transient.result.current.isSuccess).toBe(true)
      },
      { timeout: 2500 }
    )
    expect(listAwaitingMock).toHaveBeenCalledTimes(2)
  })

  it("resolves tasks from cache fallback, fresh queries, and supports refetchTask", async () => {
    const qc = createTestQueryClient()
    qc.setQueryData(approvalQueryKeys.awaiting(scope, 1, 20), {
      items: [{ taskRefId: "t-cached", assignmentRefId: "a-1" }],
      totalCount: 1,
    })
    listAwaitingMock.mockResolvedValue({ items: [], totalCount: 0 })
    listMyTasksMock.mockResolvedValue({
      items: [{ taskRefId: "t-fresh", assignmentRefId: "a-2" }],
      totalCount: 1,
    })

    const cached = renderHook(() => useApprovalTaskResolver("t-cached", "a-1"), {
      wrapper: createQueryWrapper(qc),
    })
    expect(cached.result.current.task?.taskRefId).toBe("t-cached")

    const fresh = renderHook(() => useApprovalTaskResolver("t-fresh", "a-2"), {
      wrapper: createQueryWrapper(qc),
    })
    await waitFor(() => {
      expect(fresh.result.current.task?.taskRefId).toBe("t-fresh")
    })

    listAwaitingMock.mockClear()
    listMyTasksMock.mockClear()
    await act(async () => {
      await fresh.result.current.refetchTask()
    })
    expect(listAwaitingMock).toHaveBeenCalledTimes(1)
    expect(listMyTasksMock).toHaveBeenCalledTimes(1)
  })
})
