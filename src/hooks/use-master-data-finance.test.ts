// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { searchTaxCodesQueryKey } from "@/api/generated/hooks/masterData/useSearchTaxCodes"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useSearchTaxCodesMock,
  invalidateLookupMock,
  notifySuccessMock,
  notifyErrorMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...args: unknown[]) => void>> = {}
  return {
    useSearchTaxCodesMock: vi.fn(),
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
vi.mock("@/api/generated/hooks/masterData/useSearchTaxCodes", async (importOriginal) => {
  const actual = await importOriginal<typeof TaxMod>()
  return { ...actual, useSearchTaxCodes: useSearchTaxCodesMock }
})

vi.mock("@/api/generated/hooks/masterData/useCreateTaxCode", () => mockMut("CreateTaxCode"))
vi.mock("@/api/generated/hooks/masterData/useUpdateTaxCode", () => mockMut("UpdateTaxCode"))
vi.mock("@/api/generated/hooks/masterData/useDeleteTaxCode", () => mockMut("DeleteTaxCode"))
vi.mock("@/api/generated/hooks/masterData/useActivateTaxCode", () => mockMut("ActivateTaxCode"))
vi.mock("@/api/generated/hooks/masterData/useDeactivateTaxCode", () => mockMut("DeactivateTaxCode"))
vi.mock("@/api/generated/hooks/masterData/useSetDefaultTaxCode", () => mockMut("SetDefaultTaxCode"))

import type * as TaxMod from "@/api/generated/hooks/masterData/useSearchTaxCodes"
import type * as ParsersMod from "@/lib/master-data/master-data-parsers"
import {
  usePaymentMethodMutations,
  usePaymentMethodsQuery,
  usePaymentTermMutations,
  usePaymentTermsQuery,
  useTaxCodeMutations,
  useTaxCodesQuery,
} from "@/hooks/use-master-data-finance"

describe("use-master-data-finance", () => {
  beforeEach(() => {
    notifySuccessMock.mockReset()
    notifyErrorMock.mockReset()
    invalidateLookupMock.mockReset()
    useSearchTaxCodesMock
      .mockReset()
      .mockReturnValue({ data: { items: [{ id: "tx1" }], totalCount: 1 } })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries tax codes and re-exports payment hooks", () => {
    const { result } = renderHook(() =>
      useTaxCodesQuery({ pageNumber: 1, keyword: "  vat ", taxType: "Sales", isActive: true })
    )
    expect(result.current.items).toHaveLength(1)
    expect(useSearchTaxCodesMock).toHaveBeenCalledWith(
      {
        query: { PageNumber: 1, PageSize: 20, Keyword: "vat", TaxType: "Sales", IsActive: true },
      },
      { query: { staleTime: 60_000 } }
    )
    expect(typeof usePaymentMethodsQuery).toBe("function")
    expect(typeof usePaymentMethodMutations).toBe("function")
    expect(typeof usePaymentTermsQuery).toBe("function")
    expect(typeof usePaymentTermMutations).toBe("function")
  })

  it("invalidates tax code list and lookup cache on mutation success and reports errors", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(searchTaxCodesQueryKey(), {})
    renderHook(() => useTaxCodeMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.CreateTaxCode.onSuccess?.()
      callbacks.SetDefaultTaxCode.onSuccess?.()
      callbacks.DeleteTaxCode.onError?.(new Error("In use"))
    })

    expect(qc.getQueryState(searchTaxCodesQueryKey())?.isInvalidated).toBe(true)
    expect(invalidateLookupMock).toHaveBeenCalledWith(qc, "taxCodes")
    expect(notifySuccessMock).toHaveBeenCalledWith("Default tax code updated")
    expect(notifyErrorMock).toHaveBeenCalledWith(
      "Delete failed",
      expect.any(Error),
      "Failed to delete tax code."
    )
  })
})
