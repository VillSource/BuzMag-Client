// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getLegalEntityQueryKey } from "@/api/generated/hooks/organizations/useGetLegalEntity"
import { searchLegalEntitiesQueryKey } from "@/api/generated/hooks/organizations/useSearchLegalEntities"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { toastAddMock, entityMutMock, branchMutMock, callbacks } = vi.hoisted(() => ({
  toastAddMock: vi.fn(),
  entityMutMock: vi.fn(),
  branchMutMock: vi.fn(),
  callbacks: {} as Record<string, Record<string, (...a: unknown[]) => void>>,
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/components/ui/toast", () => ({ toast: { add: toastAddMock } }))
vi.mock("@/api/generated/hooks/organizations/useSetLegalEntityHolidayCalendar", () => ({
  useSetLegalEntityHolidayCalendar: (o: {
    mutation: Record<string, (...a: unknown[]) => void>
  }) => {
    callbacks.entity = o.mutation
    return { mutateAsync: entityMutMock, isPending: false }
  },
}))
vi.mock("@/api/generated/hooks/organizations/useSetTaxBranchHolidayCalendar", () => ({
  useSetTaxBranchHolidayCalendar: (o: { mutation: Record<string, (...a: unknown[]) => void> }) => {
    callbacks.branch = o.mutation
    return { mutateAsync: branchMutMock, isPending: false }
  },
}))

import { useOrgHolidayCalendarMutations } from "@/hooks/use-org-holiday-calendar"

describe("useOrgHolidayCalendarMutations", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    entityMutMock.mockReset()
    branchMutMock.mockReset()
  })

  afterEach(() => {
    cleanup()
  })

  it("updates entity and branch holiday calendars, invalidates caches, and reports errors", () => {
    const qc = createTestQueryClient()
    const entityKey = getLegalEntityQueryKey({ path: { refId: "le-1" } })
    qc.setQueryData(entityKey, {})
    qc.setQueryData(searchLegalEntitiesQueryKey(), {})

    const { result } = renderHook(() => useOrgHolidayCalendarMutations("le-1"), {
      wrapper: createQueryWrapper(qc),
    })

    act(() => {
      void result.current.setEntityHolidayCalendar("cal-1")
      void result.current.setBranchHolidayCalendar("br-1", null)
      callbacks.entity.onSuccess?.()
      callbacks.branch.onSuccess?.()
      callbacks.branch.onError?.(new Error("Invalid calendar"))
    })

    expect(entityMutMock).toHaveBeenCalledWith({
      path: { refId: "le-1" },
      body: { holidayCalendarRefId: "cal-1" },
    })
    expect(branchMutMock).toHaveBeenCalledWith({
      path: { legalEntityRefId: "le-1", refId: "br-1" },
      body: { holidayCalendarRefId: null },
    })
    expect(qc.getQueryState(entityKey)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(searchLegalEntitiesQueryKey())?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Tax branch holiday calendar updated",
    })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Update failed" })
    )
  })
})
