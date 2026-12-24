import { useQueryClient } from "@tanstack/react-query"
import { useActivateExchangeRate } from "@/api/generated/hooks/masterData/useActivateExchangeRate"
import { useBulkUpsertExchangeRates } from "@/api/generated/hooks/masterData/useBulkUpsertExchangeRates"
import { useCreateExchangeRate } from "@/api/generated/hooks/masterData/useCreateExchangeRate"
import { useDeactivateExchangeRate } from "@/api/generated/hooks/masterData/useDeactivateExchangeRate"
import { useDeleteExchangeRate } from "@/api/generated/hooks/masterData/useDeleteExchangeRate"
import { useSearchCurrencies } from "@/api/generated/hooks/masterData/useSearchCurrencies"
import {
  searchExchangeRatesQueryKey,
  useSearchExchangeRates,
} from "@/api/generated/hooks/masterData/useSearchExchangeRates"
import { useUpdateExchangeRate } from "@/api/generated/hooks/masterData/useUpdateExchangeRate"
import {
  notifyMasterDataError,
  notifyMasterDataSuccess,
  parseMasterDataPage,
} from "@/lib/master-data/master-data-parsers"

export function useCurrenciesQuery(params: {
  pageNumber: number
  pageSize?: number
  keyword?: string
  isActive?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchCurrencies(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 5 * 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function useExchangeRatesQuery(params: {
  pageNumber: number
  pageSize?: number
  baseCurrencyCode?: string | null
  targetCurrencyCode?: string | null
  rateType?: string | null
  fromDate?: string
  toDate?: string
  isActive?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchExchangeRates(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        BaseCurrencyCode: params.baseCurrencyCode || undefined,
        TargetCurrencyCode: params.targetCurrencyCode || undefined,
        RateType: params.rateType || undefined,
        FromDate: params.fromDate || undefined,
        ToDate: params.toDate || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function useExchangeRateMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({
      queryKey: searchExchangeRatesQueryKey(),
    })
  }

  return {
    create: useCreateExchangeRate({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Exchange rate created")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Create failed", err, "Failed to create exchange rate."),
      },
    }),
    update: useUpdateExchangeRate({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Exchange rate updated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Update failed", err, "Failed to update exchange rate."),
      },
    }),
    remove: useDeleteExchangeRate({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Exchange rate deleted")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Delete failed", err, "Failed to delete exchange rate."),
      },
    }),
    activate: useActivateExchangeRate({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Exchange rate activated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to activate exchange rate."),
      },
    }),
    deactivate: useDeactivateExchangeRate({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Exchange rate deactivated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to deactivate exchange rate."),
      },
    }),
    bulkUpsert: useBulkUpsertExchangeRates({
      mutation: {
        onSuccess: (count) => {
          notifyMasterDataSuccess(`Processed ${count} exchange rate(s)`)
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Bulk upsert failed", err, "Failed to bulk upsert exchange rates."),
      },
    }),
  }
}
