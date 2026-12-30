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
import {
  masterDataErrorTitle,
  masterDataFallback,
  masterDataProcessedExchangeRates,
  masterDataSuccess,
} from "@/lib/master-data/master-data-toast"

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
          notifyMasterDataSuccess(masterDataSuccess("created", "currency"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("create"),
            err,
            masterDataFallback("create", "currency")
          ),
      },
    }),
    update: useUpdateExchangeRate({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("updated", "currency"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("update"),
            err,
            masterDataFallback("update", "currency")
          ),
      },
    }),
    remove: useDeleteExchangeRate({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deleted", "currency"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("delete"),
            err,
            masterDataFallback("delete", "currency")
          ),
      },
    }),
    activate: useActivateExchangeRate({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("activated", "currency"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("activate"),
            err,
            masterDataFallback("activate", "currency")
          ),
      },
    }),
    deactivate: useDeactivateExchangeRate({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deactivated", "currency"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("deactivate"),
            err,
            masterDataFallback("deactivate", "currency")
          ),
      },
    }),
    bulkUpsert: useBulkUpsertExchangeRates({
      mutation: {
        onSuccess: (count) => {
          notifyMasterDataSuccess(masterDataProcessedExchangeRates(count))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("bulk"),
            err,
            masterDataFallback("bulk", "currency")
          ),
      },
    }),
  }
}
