// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useBalMock, useLedgerMock, toastAddMock, callbacks, mockMut } = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    useBalMock: vi.fn(),
    useLedgerMock: vi.fn(),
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
vi.mock("@/api/generated/hooks/leave/useGetLeaveBalancesByEmployeeAndYear", () => ({
  useGetLeaveBalancesByEmployeeAndYear: useBalMock,
}))
vi.mock("@/api/generated/hooks/leave/useGetLeaveLedgerEntries", () => ({
  useGetLeaveLedgerEntries: useLedgerMock,
}))
vi.mock("@/api/generated/hooks/leave/useAccrueLeaveBalance", () => mockMut("AccrueLeaveBalance"))
vi.mock("@/api/generated/hooks/leave/useAdjustLeaveBalance", () => mockMut("AdjustLeaveBalance"))

import {
  useEmployeeLeaveBalancesQuery,
  useLeaveBalanceMutations,
  useLeaveLedgerQuery,
} from "@/hooks/use-people-leave-balances"

describe("use-people-leave-balances", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useBalMock.mockReset().mockReturnValue({ data: [] })
    useLedgerMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
  })

  afterEach(() => {
    cleanup()
  })

  it("disables leave balance and ledger queries when refIds are null", () => {
    renderHook(() => useEmployeeLeaveBalancesQuery(null, 2026))
    renderHook(() => useLeaveLedgerQuery(null, 2))

    expect(useBalMock).toHaveBeenCalledWith(
      { query: { employeeRefId: "", policyYear: 2026 } },
      { query: { enabled: false, staleTime: 30_000 } }
    )
    expect(useLedgerMock).toHaveBeenCalledWith(
      { path: { refId: "" }, query: { pageNumber: 2, pageSize: 20 } },
      { query: { enabled: false, staleTime: 15_000 } }
    )
  })

  it("invalidates only /leave/balances queries on accrue/adjust mutations", () => {
    const qc = createTestQueryClient()
    const balKey = [{ url: "/api/v1/leave/balances/by-employee" }]
    const otherKey = [{ url: "/api/v1/leave/types" }]
    qc.setQueryData(balKey, [])
    qc.setQueryData(otherKey, [])

    renderHook(() => useLeaveBalanceMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.AccrueLeaveBalance.onSuccess?.()
      callbacks.AdjustLeaveBalance.onError?.(new Error("Negative balance"))
    })

    expect(qc.getQueryState(balKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(otherKey)?.isInvalidated).toBe(false)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Leave balance accrued" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Adjustment failed" })
    )
  })
})
