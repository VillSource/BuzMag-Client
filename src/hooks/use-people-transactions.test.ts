// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getWorkforceTransactionByRefIdQueryKey } from "@/api/generated/hooks/people/useGetWorkforceTransactionByRefId"
import { searchPersonsQueryKey } from "@/api/generated/hooks/people/useSearchPersons"
import { searchWorkforceTransactionsQueryKey } from "@/api/generated/hooks/people/useSearchWorkforceTransactions"
import { searchWorkRelationshipsQueryKey } from "@/api/generated/hooks/people/useSearchWorkRelationships"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useSearchMock, useDetailMock, useTimelineMock, toastAddMock, callbacks, cancelMutMock } =
  vi.hoisted(() => ({
    useSearchMock: vi.fn(),
    useDetailMock: vi.fn(),
    useTimelineMock: vi.fn(),
    toastAddMock: vi.fn(),
    cancelMutMock: vi.fn(),
    callbacks: {} as Record<string, (...a: unknown[]) => void>,
  }))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/hooks/people/useSearchWorkforceTransactions", async (importOriginal) => {
  const actual = await importOriginal<typeof SearchMod>()
  return { ...actual, useSearchWorkforceTransactions: useSearchMock }
})
vi.mock(
  "@/api/generated/hooks/people/useGetWorkforceTransactionByRefId",
  async (importOriginal) => {
    const actual = await importOriginal<typeof DetailMod>()
    return { ...actual, useGetWorkforceTransactionByRefId: useDetailMock }
  }
)
vi.mock("@/api/generated/hooks/people/useGetPersonTransactionTimeline", () => ({
  useGetPersonTransactionTimeline: useTimelineMock,
}))
vi.mock("@/api/generated/hooks/people/useCancelScheduledWorkforceTransaction", () => ({
  useCancelScheduledWorkforceTransaction: (o: {
    mutation: Record<string, (...a: unknown[]) => void>
  }) => {
    Object.assign(callbacks, o.mutation)
    return { mutateAsync: cancelMutMock, isPending: false }
  },
}))

import type * as DetailMod from "@/api/generated/hooks/people/useGetWorkforceTransactionByRefId"
import type * as SearchMod from "@/api/generated/hooks/people/useSearchWorkforceTransactions"
import {
  usePeoplePersonTimelineQuery,
  usePeopleTransactionDetailQuery,
  usePeopleTransactionMutations,
  usePeopleTransactionsQuery,
} from "@/hooks/use-people-transactions"

describe("use-people-transactions", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    cancelMutMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useDetailMock.mockReset().mockReturnValue({ data: undefined })
    useTimelineMock.mockReset().mockReturnValue({ data: [] })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps transaction filters and disables detail/timeline when ids are null", () => {
    renderHook(() =>
      usePeopleTransactionsQuery({
        pageNumber: 1,
        pageSize: 20,
        keyword: "hire",
        legalEntityRefId: "all",
        actionType: "Hire",
        lifecycleState: "all",
        effectiveFrom: "",
        effectiveTo: "",
      })
    )
    renderHook(() => usePeopleTransactionDetailQuery(null))
    renderHook(() => usePeoplePersonTimelineQuery("p1", false))

    expect(useSearchMock).toHaveBeenCalledWith({
      query: expect.objectContaining({
        Keyword: "hire",
        LegalEntityRefId: undefined,
        ActionType: "Hire",
        LifecycleState: undefined,
      }),
    })
    expect(useDetailMock).toHaveBeenCalledWith(
      { path: { transactionRefId: "" } },
      { query: { enabled: false } }
    )
    expect(useTimelineMock).toHaveBeenCalledWith(
      { path: { personRefId: "p1" } },
      { query: { enabled: false } }
    )
  })

  it("cancels scheduled transaction, invalidates related caches, and reports errors", () => {
    const qc = createTestQueryClient()
    const detailKey = getWorkforceTransactionByRefIdQueryKey({ path: { transactionRefId: "tx1" } })
    qc.setQueryData(searchWorkforceTransactionsQueryKey(), {})
    qc.setQueryData(detailKey, {})
    qc.setQueryData(searchPersonsQueryKey(), {})
    qc.setQueryData(searchWorkRelationshipsQueryKey(), {})

    const { result } = renderHook(() => usePeopleTransactionMutations(), {
      wrapper: createQueryWrapper(qc),
    })

    act(() => {
      void result.current.cancelScheduledTransaction("tx1", { reason: "Mistake" } as never)
      callbacks.onSuccess?.({}, { path: { transactionRefId: "tx1" } })
      callbacks.onError?.(new Error("Already executed"))
    })

    expect(cancelMutMock).toHaveBeenCalledWith({
      path: { transactionRefId: "tx1" },
      body: { reason: "Mistake" },
    })
    expect(qc.getQueryState(detailKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(searchPersonsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(searchWorkRelationshipsQueryKey())?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Cancel failed" })
    )
  })
})
