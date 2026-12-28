// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { getLegalEntityQueryKey } from "@/api/generated/hooks/organizations/useGetLegalEntity"
import { searchLegalEntitiesQueryKey } from "@/api/generated/hooks/organizations/useSearchLegalEntities"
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
vi.mock("@/api/generated/hooks/organizations/useSearchLegalEntities", async (importOriginal) => {
  const actual = await importOriginal<typeof SearchMod>()
  return { ...actual, useSearchLegalEntities: useSearchMock }
})
vi.mock("@/api/generated/hooks/organizations/useGetLegalEntity", async (importOriginal) => {
  const actual = await importOriginal<typeof GetMod>()
  return { ...actual, useGetLegalEntity: useGetMock }
})
vi.mock("@/api/generated/hooks/organizations/useCreateLegalEntity", () =>
  mockMut("CreateLegalEntity")
)
vi.mock("@/api/generated/hooks/organizations/useUpdateLegalEntity", () =>
  mockMut("UpdateLegalEntity")
)
vi.mock("@/api/generated/hooks/organizations/useUpdateLegalEntityProfile", () =>
  mockMut("UpdateLegalEntityProfile")
)
vi.mock("@/api/generated/hooks/organizations/useDeleteLegalEntity", () =>
  mockMut("DeleteLegalEntity")
)
vi.mock("@/api/generated/hooks/organizations/useAddTaxBranch", () => mockMut("AddTaxBranch"))
vi.mock("@/api/generated/hooks/organizations/useUpdateTaxBranch", () => mockMut("UpdateTaxBranch"))
vi.mock("@/api/generated/hooks/organizations/useActivateTaxBranch", () =>
  mockMut("ActivateTaxBranch")
)
vi.mock("@/api/generated/hooks/organizations/useCloseTaxBranch", () => mockMut("CloseTaxBranch"))
vi.mock("@/api/generated/hooks/organizations/useRemoveTaxBranch", () => mockMut("RemoveTaxBranch"))

import type * as GetMod from "@/api/generated/hooks/organizations/useGetLegalEntity"
import type * as SearchMod from "@/api/generated/hooks/organizations/useSearchLegalEntities"
import {
  useOrgLegalEntitiesQuery,
  useOrgLegalEntityDetailQuery,
  useOrgLegalEntityMutations,
  useOrgTaxBranchMutations,
} from "@/hooks/use-org-legal-entities"

describe("use-org-legal-entities", () => {
  beforeEach(() => {
    toastAddMock.mockReset()
    useSearchMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useGetMock.mockReset().mockReturnValue({ data: undefined })
  })

  afterEach(() => {
    cleanup()
  })

  it("uppercases countryCode filter and disables detail query for null refId", () => {
    renderHook(() =>
      useOrgLegalEntitiesQuery({
        pageNumber: 1,
        pageSize: 15,
        keyword: " acme ",
        countryCode: " us ",
      })
    )
    renderHook(() => useOrgLegalEntityDetailQuery(null))

    expect(useSearchMock).toHaveBeenCalledWith({
      query: { PageNumber: 1, PageSize: 15, Keyword: "acme", CountryCode: "US" },
    })
    expect(useGetMock).toHaveBeenCalledWith({ path: { refId: "" } }, { query: { enabled: false } })
  })

  it("invalidates legal entity and branch caches on mutations", () => {
    const qc = createTestQueryClient()
    const detail = getLegalEntityQueryKey({ path: { refId: "le-1" } })
    qc.setQueryData(searchLegalEntitiesQueryKey(), {})
    qc.setQueryData(detail, {})

    renderHook(() => useOrgLegalEntityMutations(), { wrapper: createQueryWrapper(qc) })
    renderHook(() => useOrgTaxBranchMutations("le-1"), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.UpdateLegalEntityProfile.onSuccess?.({}, { path: { refId: "le-1" } })
      callbacks.CloseTaxBranch.onSuccess?.()
      callbacks.RemoveTaxBranch.onError?.(new Error("Has transactions"))
    })

    expect(qc.getQueryState(searchLegalEntitiesQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(detail)?.isInvalidated).toBe(true)
    expect(toastAddMock).toHaveBeenCalledWith({ type: "success", title: "Company profile updated" })
    expect(toastAddMock).toHaveBeenCalledWith(
      expect.objectContaining({ type: "error", title: "Remove failed" })
    )
  })
})
