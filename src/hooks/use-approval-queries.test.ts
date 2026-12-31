// @vitest-environment jsdom
import { cleanup, renderHook, waitFor } from "@testing-library/react"
import { afterEach, expect, it, vi } from "vitest"
import { createQueryWrapper } from "@/test/utils"
import {
  loadApprovals,
  useApprovalDocument,
  useAwaitingApprovalCountQuery,
} from "./use-approval-queries"
import type { ApprovalFilters } from "@/lib/approvals/approval-types"

const { client } = vi.hoisted(() => ({ client: vi.fn() }))
vi.mock("@/api/client", () => ({
  client,
  securitySchemes: { Bearer: {} },
  resolveThrowOnError: () => true,
  withUnwrap: (data: unknown) => ({ unwrap: async () => data }),
}))
vi.mock("./use-approval-scope", () => ({
  useApprovalScope: () => ({ scope: { tenantId: "t", userId: "u" }, isReady: true }),
}))
afterEach(() => {
  cleanup()
  client.mockReset()
})
const filters: ApprovalFilters = {
  view: "inbox",
  scope: "All",
  keyword: " Travel ",
  source: "HR",
  documentType: "Leave",
  overdue: true,
  page: 2,
  size: 10,
}

it("sends server filters only to the lists supporting them", async () => {
  await loadApprovals(filters)
  expect(client).toHaveBeenLastCalledWith(
    expect.objectContaining({
      url: "/api/v1/approvals/inbox",
      query: {
        Keyword: "Travel",
        Source: "HR",
        DocumentType: "Leave",
        PageNumber: 2,
        PageSize: 10,
        OverdueOnly: true,
      },
    })
  )
  await loadApprovals({ ...filters, view: "mine", scope: "OnBehalfOfOthers", status: "Returned" })
  expect(client.mock.lastCall?.[0].query).toMatchObject({
    Scope: "OnBehalfOfOthers",
    Status: "Returned",
  })
  await loadApprovals({ ...filters, view: "forMe" })
  expect(client.mock.lastCall?.[0].url).toContain("/submitted-for-me")
  expect(client.mock.lastCall?.[0].query).not.toHaveProperty("Scope")
  expect(client.mock.lastCall?.[0].query).not.toHaveProperty("OverdueOnly")
})

it("fetches counts without loading inbox rows", async () => {
  client.mockReturnValue({ totalPending: "7", overdueCount: 3 })
  const hook = renderHook(() => useAwaitingApprovalCountQuery(), { wrapper: createQueryWrapper() })
  await waitFor(() => expect(hook.result.current.data).toBe(7))
  expect(client.mock.lastCall?.[0].url).toContain("/inbox/count")
})

it("loads detail, permissions and logs directly for a deep link", async () => {
  client.mockReturnValue({})
  const hook = renderHook(() => useApprovalDocument("doc"), { wrapper: createQueryWrapper() })
  await waitFor(() => expect(hook.result.current.logs.isSuccess).toBe(true))
  expect(client).toHaveBeenCalledTimes(3)
  for (const [config] of client.mock.calls) expect(config.path).toEqual({ documentRefId: "doc" })
})

it("requests reviewed assignments independently of current document status", async () => {
  await loadApprovals({ ...filters, view: "history", status: "InReview" })
  expect(client).toHaveBeenLastCalledWith(
    expect.objectContaining({
      url: "/api/v1/approvals/inbox/history",
      query: {
        ReviewStatus: "Reviewed",
        Status: "InReview",
        Keyword: "Travel",
        Source: "HR",
        DocumentType: "Leave",
        PageNumber: 2,
        PageSize: 10,
      },
    })
  )
})
it("skips live action requests for historical reviews", async () => {
  client.mockReturnValue({})
  const hook = renderHook(() => useApprovalDocument("doc", false), {
    wrapper: createQueryWrapper(),
  })
  await waitFor(() => expect(hook.result.current.logs.isSuccess).toBe(true))
  expect(client).toHaveBeenCalledTimes(2)
  expect(hook.result.current.actions.fetchStatus).toBe("idle")
})
