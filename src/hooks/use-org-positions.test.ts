// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getPositionQueryKey } from "@/api/generated/hooks/organizations/useGetPosition"
import { getPositionReportingChainQueryKey } from "@/api/generated/hooks/organizations/useGetPositionReportingChain"
import { getPositionSubtreeQueryKey } from "@/api/generated/hooks/organizations/useGetPositionSubtree"
import { searchPositionsQueryKey } from "@/api/generated/hooks/organizations/useSearchPositions"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useSearchMock,
  useGetMock,
  useChainMock,
  useSubtreeMock,
  useVacancyMock,
  toastAddMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    useSearchMock: vi.fn(),
    useGetMock: vi.fn(),
    useChainMock: vi.fn(),
    useSubtreeMock: vi.fn(),
    useVacancyMock: vi.fn(),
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
vi.mock("@/api/generated/hooks/organizations/useSearchPositions", async (importOriginal) => {
  const actual = await importOriginal<typeof SearchMod>()
  return { ...actual, useSearchPositions: useSearchMock }
})
vi.mock("@/api/generated/hooks/organizations/useGetPosition", async (importOriginal) => {
  const actual = await importOriginal<typeof GetMod>()
  return { ...actual, useGetPosition: useGetMock }
})
vi.mock(
  "@/api/generated/hooks/organizations/useGetPositionReportingChain",
  async (importOriginal) => {
    const actual = await importOriginal<typeof ChainMod>()
    return { ...actual, useGetPositionReportingChain: useChainMock }
  }
)
vi.mock("@/api/generated/hooks/organizations/useGetPositionSubtree", async (importOriginal) => {
  const actual = await importOriginal<typeof SubMod>()
  return { ...actual, useGetPositionSubtree: useSubtreeMock }
})
vi.mock(
  "@/api/generated/hooks/organizations/useGetPositionVacancyStatus",
  async (importOriginal) => {
    const actual = await importOriginal<typeof VacMod>()
    return { ...actual, useGetPositionVacancyStatus: useVacancyMock }
  }
)
vi.mock("@/api/generated/hooks/organizations/useCreatePosition", () => mockMut("CreatePosition"))
vi.mock("@/api/generated/hooks/organizations/useUpdatePosition", () => mockMut("UpdatePosition"))
vi.mock("@/api/generated/hooks/organizations/useActivatePosition", () =>
  mockMut("ActivatePosition")
)
vi.mock("@/api/generated/hooks/organizations/useDeactivatePosition", () =>
  mockMut("DeactivatePosition")
)
vi.mock("@/api/generated/hooks/organizations/useDeletePosition", () => mockMut("DeletePosition"))

import type * as GetMod from "@/api/generated/hooks/organizations/useGetPosition"
import type * as ChainMod from "@/api/generated/hooks/organizations/useGetPositionReportingChain"
import type * as SubMod from "@/api/generated/hooks/organizations/useGetPositionSubtree"
import type * as VacMod from "@/api/generated/hooks/organizations/useGetPositionVacancyStatus"
import type * as SearchMod from "@/api/generated/hooks/organizations/useSearchPositions"
import {
  useOrgPositionDetailQuery,
  useOrgPositionMutations,
  useOrgPositionReportingChainQuery,
  useOrgPositionsQuery,
  useOrgPositionSubtreeQuery,
  useOrgPositionVacancyQuery,
} from "@/hooks/use-org-positions"

describe("use-org-positions", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useGetMock.mockReset().mockReturnValue({ data: undefined })
    useChainMock.mockReset().mockReturnValue({ data: undefined })
    useSubtreeMock.mockReset().mockReturnValue({ data: undefined })
    useVacancyMock.mockReset().mockReturnValue({ data: [] })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps position filters and disables detail/chain/subtree/vacancy queries when ids are blank", () => {
    renderHook(() =>
      useOrgPositionsQuery({
        pageNumber: 1,
        pageSize: 20,
        keyword: " lead ",
        legalEntityRefId: "le1",
        orgUnitRefId: "all",
        jobRefId: "j1",
        jobGradeRefId: "all",
        statusFilter: "active",
        leadershipFilter: "leadership",
      })
    )
    renderHook(() => useOrgPositionDetailQuery(null))
    renderHook(() => useOrgPositionReportingChainQuery(null))
    renderHook(() => useOrgPositionSubtreeQuery(null))
    renderHook(() => useOrgPositionVacancyQuery({ legalEntityRefId: "", orgUnitRefId: "all" }))

    expect(useSearchMock).toHaveBeenCalledWith({
      query: {
        PageNumber: 1,
        PageSize: 20,
        Keyword: "lead",
        LegalEntityRefId: "le1",
        OrgUnitRefId: undefined,
        JobRefId: "j1",
        JobGradeRefId: undefined,
        IsActive: true,
        IsLeadership: true,
      },
    })
    expect(useVacancyMock).toHaveBeenCalledWith(
      { query: { LegalEntityRefId: "", OrgUnitRefId: undefined, ActiveOnly: undefined } },
      { query: { enabled: false } }
    )
  })

  it("invalidates position list, detail, reporting chain, and subtree caches on mutation", () => {
    const qc = createTestQueryClient()
    const detail = getPositionQueryKey({ path: { refId: "p1" } })
    const chain = getPositionReportingChainQueryKey({ path: { refId: "p1" } })
    const sub = getPositionSubtreeQueryKey({ path: { refId: "p1" } })
    qc.setQueryData(searchPositionsQueryKey(), {})
    qc.setQueryData(detail, {})
    qc.setQueryData(chain, [])
    qc.setQueryData(sub, [])

    renderHook(() => useOrgPositionMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.UpdatePosition.onSuccess?.({}, { path: { refId: "p1" } })
      callbacks.DeactivatePosition.onError?.(new Error("Occupied"))
    })

    expect(qc.getQueryState(searchPositionsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detail)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(chain)?.isInvalidated).toBe(true)
    expect(qc.getQueryState(sub)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Deactivation failed" })
    )
  })
})
