// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { approvalQueryKeys } from "@/lib/approvals/approval-query-keys"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { triggerMock, toastAddMock, signInMock, useApprovalScopeMock } = vi.hoisted(() => ({
  triggerMock: vi.fn(),
  toastAddMock: vi.fn(),
  signInMock: vi.fn(),
  useApprovalScopeMock: vi.fn(),
}))

vi.mock("@/api/generated/clients/workflows/triggerWorkflowUserAction", () => ({
  triggerWorkflowUserAction: (args: unknown) => ({ unwrap: () => triggerMock(args) }),
}))

vi.mock("@/components/ui/toast", () => ({
  toast: { add: toastAddMock },
}))

vi.mock("@/lib/auth", () => ({
  useAuth: () => ({ signIn: signInMock }),
}))

vi.mock("@/hooks/use-approval-scope", () => ({
  useApprovalScope: useApprovalScopeMock,
}))

import { useTriggerApprovalActionMutation } from "@/hooks/use-approval-mutations"

const scope = { tenantId: "t1", userId: "u1" }

describe("useTriggerApprovalActionMutation", () => {
  beforeEach(() => {
    useApprovalScopeMock.mockReturnValue({ scope, isReady: true })
    triggerMock.mockReset()
    toastAddMock.mockReset()
    signInMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("submits trimmed payload, invalidates approval caches, and shows success toast when dispatched", async () => {
    triggerMock.mockResolvedValue({ dispatched: true })
    const qc = createTestQueryClient()
    const awaitingKey = approvalQueryKeys.awaiting(scope, 1, 20)
    const myKey = approvalQueryKeys.myTasks(scope, { status: "all", pageNumber: 1, pageSize: 20 })
    const actionsKey = approvalQueryKeys.userActions(scope, "inst-1")
    qc.setQueryData(awaitingKey, {})
    qc.setQueryData(myKey, {})
    qc.setQueryData(actionsKey, [])

    const { result } = renderHook(() => useTriggerApprovalActionMutation(), {
      wrapper: createQueryWrapper(qc),
    })

    await act(async () => {
      await result.current.mutateAsync({
        instanceId: "inst-1",
        action: "Approve",
        assignmentRefId: "  asg-9  ",
        comment: "  Looks good  ",
      })
    })

    expect(triggerMock).toHaveBeenCalledWith({
      body: {
        instanceId: "inst-1",
        action: "Approve",
        assignmentRefId: "asg-9",
        payload: { comment: "Looks good" },
      },
      throwOnError: true,
    })
    expect(qc.getQueryState(awaitingKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(myKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(actionsKey)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Decision submitted.",
    })
  })

  it("omits blank optional fields and shows warning toast when not dispatched", async () => {
    triggerMock.mockResolvedValue({ dispatched: false })
    const { result } = renderHook(() => useTriggerApprovalActionMutation(), {
      wrapper: createQueryWrapper(),
    })

    await act(async () => {
      await result.current.mutateAsync({
        instanceId: "inst-2",
        action: "Reject",
        assignmentRefId: "   ",
        comment: "",
      })
    })

    expect(triggerMock).toHaveBeenCalledWith({
      body: { instanceId: "inst-2", action: "Reject" },
      throwOnError: true,
    })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "warning",
        title: "Action could not be applied",
      })
    )
  })

  it("handles unauthorized errors by triggering signIn and forbidden errors with Access denied title", async () => {
    triggerMock.mockRejectedValueOnce({ status: 401 })
    const { result } = renderHook(() => useTriggerApprovalActionMutation(), {
      wrapper: createQueryWrapper(),
    })

    await act(async () => {
      await expect(
        result.current.mutateAsync({ instanceId: "inst-3", action: "Approve" })
      ).rejects.toBeDefined()
    })
    expect(signInMock).toHaveBeenCalledTimes(1)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Sign in required" })
    )

    toastAddMock.mockClear()
    triggerMock.mockRejectedValueOnce({ status: 403, detail: "Not assigned" })
    await act(async () => {
      await expect(
        result.current.mutateAsync({ instanceId: "inst-3", action: "Approve" })
      ).rejects.toBeDefined()
    })
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "error",
      title: "Access denied",
      description: "You do not have permission to access or perform this action.",
    })
  })
})
