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
          notifyMasterDataSuccess("Tax code created")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Create failed", err, "Failed to create tax code."),
      },
    }),
    update: useUpdateTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Tax code updated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Update failed", err, "Failed to update tax code."),
      },
    }),
    remove: useDeleteTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Tax code deleted")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Delete failed", err, "Failed to delete tax code."),
      },
    }),
    activate: useActivateTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Tax code activated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to activate tax code."),
      },
    }),
    deactivate: useDeactivateTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Tax code deactivated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to deactivate tax code."),
      },
    }),
    setDefault: useSetDefaultTaxCode({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Default tax code updated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to set default tax code."),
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
