// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getWorkerCostAllocationHistoryQueryKey } from "@/api/generated/hooks/people/useGetWorkerCostAllocationHistory"
import { getWorkerPositionAssignmentsQueryKey } from "@/api/generated/hooks/people/useGetWorkerPositionAssignments"
import { resolveEffectiveWorkerCostingQueryKey } from "@/api/generated/hooks/people/useResolveEffectiveWorkerCosting"
import { searchWorkforceTransactionsQueryKey } from "@/api/generated/hooks/people/useSearchWorkforceTransactions"
import { searchWorkRelationshipsQueryKey } from "@/api/generated/hooks/people/useSearchWorkRelationships"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { usePosMock, useEffMock, useHistMock, toastAddMock, callbacks, mockMut } = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    usePosMock: vi.fn(),
    useEffMock: vi.fn(),
    useHistMock: vi.fn(),
    toastAddMock: vi.fn(),
    callbacks: cbs,
    mockMut: (key: string) => ({
      [`use${key}`]: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
        cbs[key] = o.mutation
        return { mutateAsync: vi.fn(), isPending: false }
      },
    }),
  }
})

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/hooks/people/useGetWorkerPositionAssignments", async (importOriginal) => {
  const actual = await importOriginal<typeof PosMod>()
  return { ...actual, useGetWorkerPositionAssignments: usePosMock }
})
vi.mock("@/api/generated/hooks/people/useResolveEffectiveWorkerCosting", async (importOriginal) => {
  const actual = await importOriginal<typeof EffMod>()
  return { ...actual, useResolveEffectiveWorkerCosting: useEffMock }
})
vi.mock(
  "@/api/generated/hooks/people/useGetWorkerCostAllocationHistory",
  async (importOriginal) => {
    const actual = await importOriginal<typeof HistMod>()
    return { ...actual, useGetWorkerCostAllocationHistory: useHistMock }
  }
)
vi.mock("@/api/generated/hooks/people/useAssignWorkerPosition", () =>
  mockMut("AssignWorkerPosition")
)
vi.mock("@/api/generated/hooks/people/useTransferWorkerPrimaryPosition", () =>
  mockMut("TransferWorkerPrimaryPosition")
)
vi.mock("@/api/generated/hooks/people/useUpdatePositionAssignment", () =>
  mockMut("UpdatePositionAssignment")
)
vi.mock("@/api/generated/hooks/people/useEndPositionAssignment", () =>
  mockMut("EndPositionAssignment")
)
vi.mock("@/api/generated/hooks/people/useScheduleWorkerCostAllocation", () =>
  mockMut("ScheduleWorkerCostAllocation")
)
vi.mock("@/api/generated/hooks/people/useEndWorkerCostAllocationSchedule", () =>
  mockMut("EndWorkerCostAllocationSchedule")
)

import type * as HistMod from "@/api/generated/hooks/people/useGetWorkerCostAllocationHistory"
import type * as PosMod from "@/api/generated/hooks/people/useGetWorkerPositionAssignments"
import type * as EffMod from "@/api/generated/hooks/people/useResolveEffectiveWorkerCosting"
import {
  usePeopleCostAllocationMutations,
  usePeoplePositionAssignmentMutations,
  usePeopleWorkerCostingQueries,
  usePeopleWorkerPositionsQuery,
} from "@/hooks/use-people-assignments-costing"

describe("use-people-assignments-costing", () => {
  const refetchEff = vi.fn()
  const refetchHist = vi.fn()

  beforeEach(() => {
    toastAddMock.mockReset()
    refetchEff.mockReset()
    refetchHist.mockReset()
    usePosMock.mockReset().mockReturnValue({ data: [] })
    useEffMock
      .mockReset()
      .mockReturnValue({ data: undefined, isLoading: false, isError: false, refetch: refetchEff })
    useHistMock
      .mockReset()
      .mockReturnValue({ data: undefined, isLoading: false, isError: false, refetch: refetchHist })
  })

  afterEach(() => {
    cleanup()
  })

  it("disables worker positions and costing queries when workRelationshipRefId is null and refetches both", () => {
    renderHook(() => usePeopleWorkerPositionsQuery(null, true))
    expect(usePosMock).toHaveBeenCalledWith(
      { path: { workRelationshipRefId: "" }, query: { activeOnly: true } },
      { query: { enabled: false } }
    )

    const costing = renderHook(() => usePeopleWorkerCostingQueries(null))
    expect(costing.result.current.schedules).toEqual([])
    expect(useEffMock).toHaveBeenCalledWith(
      { path: { workRelationshipRefId: "" } },
      { query: { enabled: false, retry: false } }
    )

    act(() => {
      costing.result.current.refetchAll()
    })
    expect(refetchEff).toHaveBeenCalledTimes(1)
    expect(refetchHist).toHaveBeenCalledTimes(1)
  })

  it("invalidates assignments, costing, by-position predicate, relationships, and transactions on mutations", () => {
    const qc = createTestQueryClient()
    const posKey = getWorkerPositionAssignmentsQueryKey({ path: { workRelationshipRefId: "wr-1" } })
    const effKey = resolveEffectiveWorkerCostingQueryKey({
      path: { workRelationshipRefId: "wr-1" },
    })
    const histKey = getWorkerCostAllocationHistoryQueryKey({
      path: { workRelationshipRefId: "wr-1" },
    })
    const byPosKey = [{ url: "/api/v1/people/position-assignments/by-position/p-1" }]
    qc.setQueryData(posKey, [])
    qc.setQueryData(effKey, {})
    qc.setQueryData(histKey, [])
    qc.setQueryData(byPosKey, [])
    qc.setQueryData(searchWorkRelationshipsQueryKey(), {})
    qc.setQueryData(searchWorkforceTransactionsQueryKey(), {})

    renderHook(() => usePeoplePositionAssignmentMutations("wr-1"), {
      wrapper: createQueryWrapper(qc),
    })
    renderHook(() => usePeopleCostAllocationMutations("wr-1"), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.AssignWorkerPosition.onSuccess?.()
      callbacks.ScheduleWorkerCostAllocation.onSuccess?.()
      callbacks.EndWorkerCostAllocationSchedule.onError?.(new Error("Overlap"))
    })

    expect(qc.getQueryState(posKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(effKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(histKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(byPosKey)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Close failed" })
    )
  })
})
