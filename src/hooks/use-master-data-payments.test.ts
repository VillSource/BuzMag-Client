// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { searchPaymentMethodsQueryKey } from "@/api/generated/hooks/masterData/useSearchPaymentMethods"
import { searchPaymentTermsQueryKey } from "@/api/generated/hooks/masterData/useSearchPaymentTerms"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useTermsMock,
  useMethodsMock,
  invalidateLookupMock,
  notifySuccessMock,
  notifyErrorMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...args: unknown[]) => void>> = {}
  return {
    useTermsMock: vi.fn(),
    useMethodsMock: vi.fn(),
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
vi.mock("@/api/generated/hooks/masterData/useSearchPaymentTerms", async (importOriginal) => {
  const actual = await importOriginal<typeof TermsMod>()
  return { ...actual, useSearchPaymentTerms: useTermsMock }
})
vi.mock("@/api/generated/hooks/masterData/useSearchPaymentMethods", async (importOriginal) => {
  const actual = await importOriginal<typeof MethodsMod>()
  return { ...actual, useSearchPaymentMethods: useMethodsMock }
})

vi.mock("@/api/generated/hooks/masterData/useCreatePaymentTerm", () => mockMut("CreatePaymentTerm"))
vi.mock("@/api/generated/hooks/masterData/useUpdatePaymentTerm", () => mockMut("UpdatePaymentTerm"))
vi.mock("@/api/generated/hooks/masterData/useDeletePaymentTerm", () => mockMut("DeletePaymentTerm"))
vi.mock("@/api/generated/hooks/masterData/useActivatePaymentTerm", () =>
  mockMut("ActivatePaymentTerm")
)
vi.mock("@/api/generated/hooks/masterData/useDeactivatePaymentTerm", () =>
  mockMut("DeactivatePaymentTerm")
)
vi.mock("@/api/generated/hooks/masterData/useSetDefaultPaymentTerm", () =>
  mockMut("SetDefaultPaymentTerm")
)
vi.mock("@/api/generated/hooks/masterData/useCreatePaymentMethod", () =>
  mockMut("CreatePaymentMethod")
)
vi.mock("@/api/generated/hooks/masterData/useUpdatePaymentMethod", () =>
  mockMut("UpdatePaymentMethod")
)
vi.mock("@/api/generated/hooks/masterData/useDeletePaymentMethod", () =>
  mockMut("DeletePaymentMethod")
)
vi.mock("@/api/generated/hooks/masterData/useActivatePaymentMethod", () =>
  mockMut("ActivatePaymentMethod")
)
vi.mock("@/api/generated/hooks/masterData/useDeactivatePaymentMethod", () =>
  mockMut("DeactivatePaymentMethod")
)
vi.mock("@/api/generated/hooks/masterData/useSetDefaultPaymentMethod", () =>
  mockMut("SetDefaultPaymentMethod")
)

import type * as MethodsMod from "@/api/generated/hooks/masterData/useSearchPaymentMethods"
import type * as TermsMod from "@/api/generated/hooks/masterData/useSearchPaymentTerms"
import type * as ParsersMod from "@/lib/master-data/master-data-parsers"
import {
  usePaymentMethodMutations,
  usePaymentMethodsQuery,
  usePaymentTermMutations,
  usePaymentTermsQuery,
} from "@/hooks/use-master-data-payments"

describe("use-master-data-payments", () => {
  beforeEach(() => {
    notifySuccessMock.mockReset()
    notifyErrorMock.mockReset()
    invalidateLookupMock.mockReset()
    useTermsMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
    useMethodsMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
  })

  afterEach(() => {
    cleanup()
  })

  it("queries payment terms and payment methods with trimmed filters", () => {
    renderHook(() => usePaymentTermsQuery({ pageNumber: 1, keyword: " net 30 ", isActive: true }))
    renderHook(() => usePaymentMethodsQuery({ pageNumber: 2, category: "Bank", keyword: " " }))

    expect(useTermsMock).toHaveBeenCalledWith(
      { query: { PageNumber: 1, PageSize: 20, Keyword: "net 30", IsActive: true } },
      { query: { staleTime: 60_000 } }
    )
    expect(useMethodsMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 2,
          PageSize: 20,
          Keyword: undefined,
          Category: "Bank",
          IsActive: undefined,
        },
      },
      { query: { staleTime: 60_000 } }
    )
  })

  it("invalidates payment term/method queries and lookup caches on mutations", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(searchPaymentTermsQueryKey(), {})
    qc.setQueryData(searchPaymentMethodsQueryKey(), {})

    renderHook(() => usePaymentTermMutations(), { wrapper: createQueryWrapper(qc) })
    renderHook(() => usePaymentMethodMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.CreatePaymentTerm.onSuccess?.()
      callbacks.SetDefaultPaymentMethod.onSuccess?.()
      callbacks.DeletePaymentMethod.onError?.(new Error("Locked"))
    })

    expect(qc.getQueryState(searchPaymentTermsQueryKey())?.isInvalidated).toBe(true)
    expect(qc.getQueryState(searchPaymentMethodsQueryKey())?.isInvalidated).toBe(true)
    expect(invalidateLookupMock).toHaveBeenCalledWith(qc, "paymentTerms")
    expect(invalidateLookupMock).toHaveBeenCalledWith(qc, "paymentMethods")
    expect(notifyErrorMock).toHaveBeenCalledWith(
      "Delete failed",
      expect.any(Error),
      "Failed to delete payment method."
    )
  })
})
