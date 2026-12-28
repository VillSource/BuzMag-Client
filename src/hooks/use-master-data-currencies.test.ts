// @vitest-environment jsdom
import { act, cleanup, renderHook } from "@testing-library/react"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { searchExchangeRatesQueryKey } from "@/api/generated/hooks/masterData/useSearchExchangeRates"
import { createQueryWrapper, createTestQueryClient } from "@/test/utils"

const {
  useSearchCurrenciesMock,
  useSearchExchangeRatesMock,
  notifySuccessMock,
  notifyErrorMock,
  callbacks,
  mockMut,
} = vi.hoisted(() => {
  const cbs: Record<string, Record<string, (...args: unknown[]) => void>> = {}
  return {
    useSearchCurrenciesMock: vi.fn(),
    useSearchExchangeRatesMock: vi.fn(),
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
vi.mock("@/lib/master-data/master-data-parsers", async (importOriginal) => {
  const actual = await importOriginal<typeof ParsersMod>()
  return {
    ...actual,
    notifyMasterDataSuccess: notifySuccessMock,
    notifyMasterDataError: notifyErrorMock,
  }
})
vi.mock("@/api/generated/hooks/masterData/useSearchCurrencies", () => ({
  useSearchCurrencies: useSearchCurrenciesMock,
}))
vi.mock("@/api/generated/hooks/masterData/useSearchExchangeRates", async (importOriginal) => {
  const actual = await importOriginal<typeof RatesMod>()
  return { ...actual, useSearchExchangeRates: useSearchExchangeRatesMock }
})

vi.mock("@/api/generated/hooks/masterData/useCreateExchangeRate", () =>
  mockMut("CreateExchangeRate")
)
vi.mock("@/api/generated/hooks/masterData/useUpdateExchangeRate", () =>
  mockMut("UpdateExchangeRate")
)
vi.mock("@/api/generated/hooks/masterData/useDeleteExchangeRate", () =>
  mockMut("DeleteExchangeRate")
)
vi.mock("@/api/generated/hooks/masterData/useActivateExchangeRate", () =>
  mockMut("ActivateExchangeRate")
)
vi.mock("@/api/generated/hooks/masterData/useDeactivateExchangeRate", () =>
  mockMut("DeactivateExchangeRate")
)
vi.mock("@/api/generated/hooks/masterData/useBulkUpsertExchangeRates", () =>
  mockMut("BulkUpsertExchangeRates")
)

import type * as RatesMod from "@/api/generated/hooks/masterData/useSearchExchangeRates"
import type * as ParsersMod from "@/lib/master-data/master-data-parsers"
import {
  useCurrenciesQuery,
  useExchangeRateMutations,
  useExchangeRatesQuery,
} from "@/hooks/use-master-data-currencies"

describe("use-master-data-currencies", () => {
  beforeEach(() => {
    notifySuccessMock.mockReset()
    notifyErrorMock.mockReset()
    useSearchCurrenciesMock
      .mockReset()
      .mockReturnValue({ data: { items: [{ code: "USD" }], totalCount: 1 } })
    useSearchExchangeRatesMock.mockReset().mockReturnValue({ data: { items: [], totalCount: 0 } })
  })

  afterEach(() => {
    cleanup()
  })

  it("passes normalized pagination and filter params for currencies and exchange rates", () => {
    const c = renderHook(() =>
      useCurrenciesQuery({ pageNumber: 1, keyword: "  usd  ", isActive: true })
    )
    expect(c.result.current.items).toHaveLength(1)
    expect(useSearchCurrenciesMock).toHaveBeenCalledWith(
      { query: { PageNumber: 1, PageSize: 20, Keyword: "usd", IsActive: true } },
      { query: { staleTime: 300_000 } }
    )

    renderHook(() =>
      useExchangeRatesQuery({
        pageNumber: 2,
        pageSize: 50,
        baseCurrencyCode: "USD",
        targetCurrencyCode: "",
        rateType: null,
      })
    )
    expect(useSearchExchangeRatesMock).toHaveBeenCalledWith(
      {
        query: {
          PageNumber: 2,
          PageSize: 50,
          BaseCurrencyCode: "USD",
          TargetCurrencyCode: undefined,
          RateType: undefined,
          FromDate: undefined,
          ToDate: undefined,
          IsActive: undefined,
        },
      },
      { query: { staleTime: 60_000 } }
    )
  })

  it("invalidates exchange rates and notifies on all mutation success/error callbacks", () => {
    const qc = createTestQueryClient()
    qc.setQueryData(searchExchangeRatesQueryKey(), {})
    renderHook(() => useExchangeRateMutations(), { wrapper: createQueryWrapper(qc) })

    act(() => {
      callbacks.CreateExchangeRate.onSuccess?.()
      callbacks.UpdateExchangeRate.onSuccess?.()
      callbacks.DeleteExchangeRate.onSuccess?.()
      callbacks.ActivateExchangeRate.onSuccess?.()
      callbacks.DeactivateExchangeRate.onSuccess?.()
      callbacks.BulkUpsertExchangeRates.onSuccess?.(5)
      callbacks.BulkUpsertExchangeRates.onError?.(new Error("bad csv"))
    })

    expect(qc.getQueryState(searchExchangeRatesQueryKey())?.isInvalidated).toBe(true)
    expect(notifySuccessMock).toHaveBeenCalledWith("Processed 5 exchange rate(s)")
    expect(notifyErrorMock).toHaveBeenCalledWith(
      "Bulk upsert failed",
      expect.any(Error),
      "Failed to bulk upsert exchange rates."
    )
  })
})
