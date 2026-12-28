// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getCostCenterQueryKey } from "@/api/generated/hooks/organizations/useGetCostCenter"
import { lookupCostCentersQueryKey } from "@/api/generated/hooks/organizations/useLookupCostCenters"
import { searchCostCentersQueryKey } from "@/api/generated/hooks/organizations/useSearchCostCenters"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const { useSearchMock, useGetMock, toastAddMock, callbacks, mockMut } = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...a: unknown[]) => void>> = {}
  return {
    useSearchMock: vi.fn(),
    useGetMock: vi.fn(),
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
vi.mock("@/api/generated/hooks/organizations/useSearchCostCenters", async (importOriginal) => {
  const actual = await importOriginal<typeof SearchMod>()
  return { ...actual, useSearchCostCenters: useSearchMock }
})
vi.mock("@/api/generated/hooks/organizations/useGetCostCenter", async (importOriginal) => {
  const actual = await importOriginal<typeof GetMod>()
  return { ...actual, useGetCostCenter: useGetMock }
})
vi.mock("@/api/generated/hooks/organizations/useCreateCostCenter", () =>
  mockMut("CreateCostCenter")
)
vi.mock("@/api/generated/hooks/organizations/useUpdateCostCenter", () =>
  mockMut("UpdateCostCenter")
)
vi.mock("@/api/generated/hooks/organizations/useDeleteCostCenter", () =>
  mockMut("DeleteCostCenter")
)
vi.mock("@/api/generated/hooks/organizations/useActivateCostCenter", () =>
  mockMut("ActivateCostCenter")
)
vi.mock("@/api/generated/hooks/organizations/useDeactivateCostCenter", () =>
  mockMut("DeactivateCostCenter")
)
vi.mock("@/api/generated/hooks/organizations/useBlockCostCenterPosting", () =>
  mockMut("BlockCostCenterPosting")
)
vi.mock("@/api/generated/hooks/organizations/useUnblockCostCenterPosting", () =>
  mockMut("UnblockCostCenterPosting")
)

import type * as GetMod from "@/api/generated/hooks/organizations/useGetCostCenter"
import type * as SearchMod from "@/api/generated/hooks/organizations/useSearchCostCenters"
import {
  useOrgCostCenterDetailQuery,
  useOrgCostCenterMutations,
  useOrgCostCentersQuery,
} from "@/hooks/use-org-cost-centers"

describe("use-org-cost-centers", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useGetMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("maps cost center filters and disables detail query for null refId", () => {
    renderHook(() =>
      useOrgCostCentersQuery({
        pageNumber: 1,
        pageSize: 20,
        keyword: "  cc  ",
        legalEntityRefId: "le-1",
        functionType: "all",
        statusFilter: "active",
        postingFilter: "blocked",
      })
    )
    renderHook(() => useOrgCostCenterDetailQuery(null))

    expect(useSearchMock).toHaveBeenCalledWith({
      query: {
        PageNumber: 1,
        PageSize: 20,
        Keyword: "cc",
        LegalEntityRefId: "le-1",
        FunctionType: undefined,
        IsActive: true,
        IsPostingBlocked: true,
      },
    })
    expect(useGetMock).toHaveBeenCalledWith({ path: { refId: "" } }, { query: { enabled: false } })
  })

  it("invalidates search, lookup, and detail caches and toasts on mutations", () => {
    const qc = createTestQueryClient()
    const detailKey = getCostCenterQueryKey({ path: { refId: "cc-1" } })
    qc.setQueryData(searchCostCentersQueryKey(), {})
    qc.setQueryData(lookupCostCentersQueryKey(), {})
    qc.setQueryData(detailKey, {})

    renderHook(() => useOrgCostCenterMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.CreateCostCenter.onSuccess?.()
      callbacks.BlockCostCenterPosting.onSuccess?.({}, { path: { refId: "cc-1" } })
      callbacks.UnblockCostCenterPosting.onError?.(new Error("Locked"))
    })

    expect(qc.getQueryState(searchCostCentersQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(lookupCostCentersQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detailKey)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Posting blocked" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Unblock failed" })
    )
  })
})
