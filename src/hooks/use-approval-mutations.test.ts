// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"
import { submitCommand, useApprovalMutation } from "./use-approval-mutations"

const { client, add, signIn } = vi.hoisted(() => ({
  client: vi.fn(),
  add: vi.fn(),
  signIn: vi.fn(),
}))
vi.mock("@/api/client", () => ({
  client,
  securitySchemes: { Bearer: {} },
  resolveThrowOnError: () => true,
  withUnwrap: (data: unknown) => ({ unwrap: async () => data }),
}))
vi.mock("./use-approval-scope", () => ({
  useApprovalScope: () => ({ scope: { tenantId: "t", userId: "u" } }),
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add } }))
vi.mock("@/lib/auth", () => ({ useAuth: () => ({ signIn }) }))
afterEach(() => {
  cleanup()
  vi.resetAllMocks()
})

it("posts the selected review and optional structured input", async () => {
  client.mockReturnValue({ applied: true })
  expect(
    await submitCommand({
      kind: "decision",
      documentRefId: "doc",
      action: "Revise",
      reviewRefId: "rev",
      comment: " fix ",
      actionInput: { days: 2 },
    })
  ).toBe(true)
  expect(client.mock.lastCall?.[0]).toMatchObject({
    path: { documentRefId: "doc" },
    body: { action: "Revise", comment: "fix", reviewRefId: "rev", actionInput: { days: 2 } },
  })
})

it("keeps comments and withdrawals separate", async () => {
  expect(await submitCommand({ kind: "comment", documentRefId: "doc", comment: "  " })).toBe(false)
  expect(client).not.toHaveBeenCalled()
  client.mockReturnValue({ id: 1 })
  await submitCommand({ kind: "comment", documentRefId: "doc", comment: " note " })
  expect(client.mock.lastCall?.[0].url).toContain("/comments")
  expect(client.mock.lastCall?.[0].body).toEqual({ comment: "note" })
  client.mockReturnValue(false)
  expect(await submitCommand({ kind: "withdraw", documentRefId: "doc", comment: " change " })).toBe(
    false
  )
  expect(client.mock.lastCall?.[0].body).toEqual({ reason: "change" })
})

it("warns on unapplied decisions and refreshes only this owner's approvals", async () => {
  const qc = createTestQueryClient()
  const key = ["approvals", "t", "u", "counts"]
  const other = ["approvals", "t", "other", "counts"]
  qc.setQueryData(key, {})
  qc.setQueryData(other, {})
  client.mockReturnValue({ applied: false })
  const hook = renderHook(() => useApprovalMutation(), { wrapper: createQueryWrapper(qc) })
  await act(async () => {
    await hook.result.current.mutateAsync({
      kind: "decision",
      documentRefId: "doc",
      action: "Approve",
      reviewRefId: "r",
    })
  })
  expect(add).toHaveBeenCalledWith(expect.objectContaining({ type: "warning" }))
  expect(qc.getQueryState(key)?.isInvalidated).toBe(true)
  expect(qc.getQueryState(other)?.isInvalidated).toBe(false)
})
