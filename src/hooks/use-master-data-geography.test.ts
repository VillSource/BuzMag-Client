// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { searchRegionsQueryKey } from "@/api/generated/hooks/masterData/useSearchRegions"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useSearchCountriesMock,
  useSearchLanguagesMock,
  useSearchRegionsMock,
  invalidateLookupMock,
  notifySuccessMock,
  notifyErrorMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...args: unknown[]) => void>> = {}
  return {
    useSearchCountriesMock: vi.fn(),
    useSearchLanguagesMock: vi.fn(),
    useSearchRegionsMock: vi.fn(),
    invalidateLookupMock: vi.fn(),
    notifySuccessMock: vi.fn(),
    notifyErrorMock: vi.fn(),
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
vi.mock("@/hooks/use-master-data-options", () => ({
  invalidateMasterDataLookupCache: invalidateLookupMock,
}))
vi.mock("@/lib/master-data/master-data-parsers", async (importOriginal) => {
  const actual = await importOriginal<typeof ParsersMod>()
  return {
    ...actual,
    notifyMasterDataSuccess: notifySuccessMock,
    notifyMasterDataError: notifyErrorMock,
  }
})
vi.mock("@/api/generated/hooks/masterData/useSearchCountries", () => ({
  useSearchCountries: useSearchCountriesMock,
}))
vi.mock("@/api/generated/hooks/masterData/useSearchLanguages", () => ({
  useSearchLanguages: useSearchLanguagesMock,
}))
vi.mock("@/api/generated/hooks/masterData/useSearchRegions", async (importOriginal) => {
  const actual = await importOriginal<typeof RegionsMod>()
  return { ...actual, useSearchRegions: useSearchRegionsMock }
})

vi.mock("@/api/generated/hooks/masterData/useCreateRegion", () => mockMut("CreateRegion"))
vi.mock("@/api/generated/hooks/masterData/useUpdateRegion", () => mockMut("UpdateRegion"))
vi.mock("@/api/generated/hooks/masterData/useDeleteRegion", () => mockMut("DeleteRegion"))
vi.mock("@/api/generated/hooks/masterData/useActivateRegion", () => mockMut("ActivateRegion"))
vi.mock("@/api/generated/hooks/masterData/useDeactivateRegion", () => mockMut("DeactivateRegion"))

import type * as RegionsMod from "@/api/generated/hooks/masterData/useSearchRegions"
import type * as ParsersMod from "@/lib/master-data/master-data-parsers"
import {
  useCountriesQuery,
  useLanguagesQuery,
  useRegionMutations,
  useRegionsQuery,
} from "@/hooks/use-master-data-geography"

describe("use-master-data-geography", () => {
  beforeEach(() => {
    notifySuccessMock.mockReset()
    notifyErrorMock.mockReset()
    invalidateLookupMock.mockReset()
    useSearchCountriesMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useSearchLanguagesMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useSearchRegionsMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries countries, languages, and regions with trimmed filters", () => {
    renderHook(() => useCountriesQuery({ pageNumber: 1, keyword: "  in  " }))
    renderHook(() => useLanguagesQuery({ pageNumber: 1, isRightToLeft: true }))
    renderHook(() =>
      useRegionsQuery({ pageNumber: 1, countryCode: "US", regionType: null, keyword: " ca " })
    )

    expect(useSearchCountriesMock).toHaveBeenCalledWith(
      { query: { PageNumber: 1, PageSize: 20, Keyword: "in", IsActive: undefined } },
      { query: { staleTime: 300_000 } }
    )
    expect(useSearchLanguagesMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 1,
          PageSize: 20,
          Keyword: undefined,
          IsActive: undefined,
          IsRightToLeft: true,
        },
      },
      { query: { staleTime: 300_000 } }
    )
    expect(useSearchRegionsMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 1,
          PageSize: 20,
          Keyword: "ca",
          CountryCode: "US",
          RegionType: undefined,
          IsActive: undefined,
        },
      },
      { query: { staleTime: 60_000 } }
    )
  })

  it("invalidates regions and lookup cache on mutation success and handles errors", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(searchRegionsQueryKey(), {})
    renderHook(() => useRegionMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.CreateRegion.onSuccess?.()
      callbacks.DeactivateRegion.onSuccess?.()
      callbacks.UpdateRegion.onError?.(new Error("Bad code"))
    })

    expect(qc.getQueryState(searchRegionsQueryKey())?.isInvalidated).toBe(true)
    expect(invalidateLookupMock).toHaveBeenCalledWith(qc, "regions")
    expect(notifySuccessMock).toHaveBeenCalledWith("Region created")
    expect(notifyErrorMock).toHaveBeenCalledWith(
      "Update failed",
      expect.any(Error),
      "Failed to update region."
    )
  })
})
