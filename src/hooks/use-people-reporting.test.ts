// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { useMgrMock, useReportsMock, useIncMock } = vi.hoisted(() => ({
  useMgrMock: vi.fn(),
  useReportsMock: vi.fn(),
  useIncMock: vi.fn(),
}))

vi.mock("@/lib/auth/oidc-config", () => ({
  getAccessToken: async () => null,
  oidcConfig: {},
  userManager: {},
}))
vi.mock("@/api/generated/hooks/people/useResolvePersonEffectiveManager", () => ({
  useResolvePersonEffectiveManager: useMgrMock,
}))
vi.mock("@/api/generated/hooks/people/useGetPersonDirectReports", () => ({
  useGetPersonDirectReports: useReportsMock,
}))
vi.mock("@/api/generated/hooks/people/useGetPositionIncumbents", () => ({
  useGetPositionIncumbents: useIncMock,
}))

import {
  usePeoplePersonReportingQueries,
  usePeoplePositionIncumbentsQuery,
} from "@/hooks/use-people-reporting"

describe("use-people-reporting", () => {
  const refetchMgr = vi.fn()
  const refetchRep = vi.fn()

  beforeEach(() => {
    refetchMgr.mockReset()
    refetchRep.mockReset()
    useMgrMock
      .mockReset()
      .mockReturnValue({
        data: { personRefId: "m1" },
        isLoading: false,
        isError: false,
        refetch: refetchMgr,
      })
    useReportsMock
      .mockReset()
      .mockReturnValue({ data: undefined, isLoading: false, isError: false, refetch: refetchRep })
    useIncMock.mockReset().mockReturnValue({ data: [] })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps legalEntityRefId='all' to undefined, disables on null ids, and triggers refetch callbacks", () => {
    const { result } = renderHook(() => usePeoplePersonReportingQueries("p1", "all"))
    expect(useMgrMock).toHaveBeenCalledWith(
      {
        path: { personRefId: "p1" },
        query: { legalEntityRefId: undefined, fallbackToOuManager: true, climbToFirstActive: true },
      },
      { query: { enabled: true, retry: false } }
    )
    expect(result.current.directReports).toEqual([])
    act(() => {
      result.current.refetchManager()
      result.current.refetchDirectReports()
    })
    expect(refetchMgr).toHaveBeenCalledTimes(1)
    expect(refetchRep).toHaveBeenCalledTimes(1)

    renderHook(() => usePeoplePositionIncumbentsQuery(null))
    expect(useIncMock).toHaveBeenCalledWith(
      { path: { positionRefId: "" }, query: { includeActing: true } },
      { query: { enabled: false } }
    )
  })
})
