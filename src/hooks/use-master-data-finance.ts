import { useQueryClient } from "@tanstack/react-query"
import { useActivateTaxCode } from "@/api/generated/hooks/masterData/useActivateTaxCode"
import { useCreateTaxCode } from "@/api/generated/hooks/masterData/useCreateTaxCode"
import { useDeactivateTaxCode } from "@/api/generated/hooks/masterData/useDeactivateTaxCode"
import { useDeleteTaxCode } from "@/api/generated/hooks/masterData/useDeleteTaxCode"
import {
  searchTaxCodesQueryKey,
  useSearchTaxCodes,
} from "@/api/generated/hooks/masterData/useSearchTaxCodes"
import { useSetDefaultTaxCode } from "@/api/generated/hooks/masterData/useSetDefaultTaxCode"
import { useUpdateTaxCode } from "@/api/generated/hooks/masterData/useUpdateTaxCode"
import { invalidateMasterDataLookupCache } from "@/hooks/use-master-data-options"
import {
  notifyMasterDataError,
  notifyMasterDataSuccess,
  parseMasterDataPage,
} from "@/lib/master-data/master-data-parsers"
import {
  masterDataErrorTitle,
  masterDataFallback,
  masterDataSuccess,
} from "@/lib/master-data/master-data-toast"

export function useTaxCodesQuery(params: {
  pageNumber: number
  pageSize?: number
  keyword?: string
  taxType?: string | null
  isActive?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchTaxCodes(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        TaxType: params.taxType || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function useTaxCodeMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: searchTaxCodesQueryKey() })
    void invalidateMasterDataLookupCache(queryClient, "taxCodes")
  }

  return {
    create: useCreateTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("created", "taxCode"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("create"),
            err,
            masterDataFallback("create", "taxCode")
          ),
      },
    }),
    update: useUpdateTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("updated", "taxCode"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("update"),
            err,
            masterDataFallback("update", "taxCode")
          ),
      },
    }),
    remove: useDeleteTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deleted", "taxCode"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("delete"),
            err,
            masterDataFallback("delete", "taxCode")
          ),
      },
    }),
    activate: useActivateTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("activated", "taxCode"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("activate"),
            err,
            masterDataFallback("activate", "taxCode")
          ),
      },
    }),
    deactivate: useDeactivateTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deactivated", "taxCode"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("deactivate"),
            err,
            masterDataFallback("deactivate", "taxCode")
          ),
      },
    }),
    setDefault: useSetDefaultTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("defaultUpdated", "taxCode"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("defaultUpdate", "taxCode")
          ),
      },
    }),
  }
}

export {
  usePaymentMethodMutations,
  usePaymentMethodsQuery,
  usePaymentTermMutations,
  usePaymentTermsQuery,
} from "@/hooks/use-master-data-payments"
