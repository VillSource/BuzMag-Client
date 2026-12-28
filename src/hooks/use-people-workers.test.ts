// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getWorkRelationshipByRefIdQueryKey } from "@/api/generated/hooks/people/useGetWorkRelationshipByRefId"
import { searchWorkRelationshipsQueryKey } from "@/api/generated/hooks/people/useSearchWorkRelationships"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useSearchMock, useGetMock, useByPersonMock, toastAddMock, callbacks, mockMut } = vi.hoisted(
  () => {
    const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
    return {
      useSearchMock: vi.fn(),
      useGetMock: vi.fn(),
      useByPersonMock: vi.fn(),
      toastAddMock: vi.fn(),
      callbacks: cbs,
      mockMut: (key: string) => ({
        [`use${key}`]: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
          cbs[key] = o.mutation
          return { mutateAsync: vi.fn(), isPending: false }
        },
      }),
    }
  }
)

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/hooks/people/useSearchWorkRelationships", async (importOriginal) => {
  const actual = await importOriginal<typeof SearchMod>()
  return { ...actual, useSearchWorkRelationships: useSearchMock }
})
vi.mock("@/api/generated/hooks/people/useGetWorkRelationshipByRefId", async (importOriginal) => {
  const actual = await importOriginal<typeof GetMod>()
  return { ...actual, useGetWorkRelationshipByRefId: useGetMock }
})
vi.mock("@/api/generated/hooks/people/useGetWorkRelationshipsByPerson", () => ({
  useGetWorkRelationshipsByPerson: useByPersonMock,
}))
vi.mock("@/api/generated/hooks/people/useHireWorker", () => mockMut("HireWorker"))
vi.mock("@/api/generated/hooks/people/useUpdateWorkRelationshipTerms", () =>
  mockMut("UpdateWorkRelationshipTerms")
)
vi.mock("@/api/generated/hooks/people/useConfirmWorkerProbation", () =>
  mockMut("ConfirmWorkerProbation")
)
vi.mock("@/api/generated/hooks/people/useExtendWorkerProbation", () =>
  mockMut("ExtendWorkerProbation")
)
vi.mock("@/api/generated/hooks/people/useStartWorkerLeaveOfAbsence", () =>
  mockMut("StartWorkerLeaveOfAbsence")
)
vi.mock("@/api/generated/hooks/people/useReturnWorkerFromLeave", () =>
  mockMut("ReturnWorkerFromLeave")
)
vi.mock("@/api/generated/hooks/people/useSuspendWorker", () => mockMut("SuspendWorker"))
vi.mock("@/api/generated/hooks/people/useReinstateWorker", () => mockMut("ReinstateWorker"))
vi.mock("@/api/generated/hooks/people/useTerminateWorker", () => mockMut("TerminateWorker"))
vi.mock("@/api/generated/hooks/people/useRehireWorker", () => mockMut("RehireWorker"))
vi.mock("@/api/generated/hooks/people/useCancelPreHire", () => mockMut("CancelPreHire"))

import type * as GetMod from "@/api/generated/hooks/people/useGetWorkRelationshipByRefId"
import type * as SearchMod from "@/api/generated/hooks/people/useSearchWorkRelationships"
import {
  usePeoplePersonWorkersQuery,
  usePeopleWorkerDetailQuery,
  usePeopleWorkerMutations,
  usePeopleWorkersQuery,
} from "@/hooks/use-people-workers"

describe("use-people-workers", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useGetMock.mockReset().mockReturnValue({ data: undefined })
    useByPersonMock.mockReset().mockReturnValue({ data: [] })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps worker filters and disables detail/by-person queries when ids are null", () => {
    renderHook(() =>
      usePeopleWorkersQuery({
        pageNumber: 1,
        pageSize: 20,
        keyword: "ada",
        legalEntityRefId: "all",
        workerType: "Employee",
        engagementCategory: "all",
        status: "Active",
        asOfDate: "",
      })
    )
    renderHook(() => usePeopleWorkerDetailQuery(null))
    renderHook(() => usePeoplePersonWorkersQuery("p1", false))

    expect(useSearchMock).toHaveBeenCalledWith({
      query: expect.objectContaining({
        Keyword: "ada",
        LegalEntityRefId: undefined,
        WorkerType: "Employee",
        EngagementCategory: undefined,
        Status: "Active",
      }),
    })
    expect(useGetMock).toHaveBeenCalledWith(
      { path: { workRelationshipRefId: "" } },
      { query: { enabled: false } }
    )
    expect(useByPersonMock).toHaveBeenCalledWith(
      { path: { personRefId: "p1" } },
      { query: { enabled: false } }
    )
  })

  it("invalidates worker list, detail, and related predicate caches on hire/transition mutations", () => {
    const qc = createTestQueryClient()
    const detailKey = getWorkRelationshipByRefIdQueryKey({ path: { workRelationshipRefId: "wr1" } })
    const relatedKey = [{ url: "/api/v1/people/position-assignments/wr1" }]
    qc.setQueryData(searchWorkRelationshipsQueryKey(), {})
    qc.setQueryData(detailKey, {})
    qc.setQueryData(relatedKey, [])

    renderHook(() => usePeopleWorkerMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.HireWorker.onSuccess?.()
      callbacks.TerminateWorker.onSuccess?.({}, { path: { workRelationshipRefId: "wr1" } })
      callbacks.RehireWorker.onError?.(new Error("Blacklist"))
    })

    expect(qc.getQueryState(searchWorkRelationshipsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detailKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(relatedKey)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Worker terminated" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Rehire failed" })
    )
  })
})
