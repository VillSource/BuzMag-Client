import { useQueryClient } from "@tanstack/react-query"
import { useActivatePaymentMethod } from "@/api/generated/hooks/masterData/useActivatePaymentMethod"
import { useActivatePaymentTerm } from "@/api/generated/hooks/masterData/useActivatePaymentTerm"
import { useCreatePaymentMethod } from "@/api/generated/hooks/masterData/useCreatePaymentMethod"
import { useCreatePaymentTerm } from "@/api/generated/hooks/masterData/useCreatePaymentTerm"
import { useDeactivatePaymentMethod } from "@/api/generated/hooks/masterData/useDeactivatePaymentMethod"
import { useDeactivatePaymentTerm } from "@/api/generated/hooks/masterData/useDeactivatePaymentTerm"
import { useDeletePaymentMethod } from "@/api/generated/hooks/masterData/useDeletePaymentMethod"
import { useDeletePaymentTerm } from "@/api/generated/hooks/masterData/useDeletePaymentTerm"
import {
  searchPaymentMethodsQueryKey,
  useSearchPaymentMethods,
} from "@/api/generated/hooks/masterData/useSearchPaymentMethods"
import {
  searchPaymentTermsQueryKey,
  useSearchPaymentTerms,
} from "@/api/generated/hooks/masterData/useSearchPaymentTerms"
import { useSetDefaultPaymentMethod } from "@/api/generated/hooks/masterData/useSetDefaultPaymentMethod"
import { useSetDefaultPaymentTerm } from "@/api/generated/hooks/masterData/useSetDefaultPaymentTerm"
import { useUpdatePaymentMethod } from "@/api/generated/hooks/masterData/useUpdatePaymentMethod"
import { useUpdatePaymentTerm } from "@/api/generated/hooks/masterData/useUpdatePaymentTerm"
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

export function usePaymentTermsQuery(params: {
  pageNumber: number
  pageSize?: number
  keyword?: string
  isActive?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchPaymentTerms(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

function paymentMutationOpts(opts: {
  invalidate: () => void
  successTitle: string
  errorTitle: string
  errorFallback: string
}) {
  return {
    mutation: {
      onSuccess: () => {
        notifyMasterDataSuccess(opts.successTitle)
        opts.invalidate()
      },
      onError: (err: unknown) => notifyMasterDataError(opts.errorTitle, err, opts.errorFallback),
    },
  }
}

export function usePaymentTermMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: searchPaymentTermsQueryKey() })
    void invalidateMasterDataLookupCache(queryClient, "paymentTerms")
  }

  return {
    create: useCreatePaymentTerm(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("created", "paymentTerm"),
        errorTitle: masterDataErrorTitle("create"),
        errorFallback: masterDataFallback("create", "paymentTerm"),
      })
    ),
    update: useUpdatePaymentTerm(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("updated", "paymentTerm"),
        errorTitle: masterDataErrorTitle("update"),
        errorFallback: masterDataFallback("update", "paymentTerm"),
      })
    ),
    remove: useDeletePaymentTerm(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("deleted", "paymentTerm"),
        errorTitle: masterDataErrorTitle("delete"),
        errorFallback: masterDataFallback("delete", "paymentTerm"),
      })
    ),
    activate: useActivatePaymentTerm(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("activated", "paymentTerm"),
        errorTitle: masterDataErrorTitle("action"),
        errorFallback: masterDataFallback("activate", "paymentTerm"),
      })
    ),
    deactivate: useDeactivatePaymentTerm(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("deactivated", "paymentTerm"),
        errorTitle: masterDataErrorTitle("action"),
        errorFallback: masterDataFallback("deactivate", "paymentTerm"),
      })
    ),
    setDefault: useSetDefaultPaymentTerm(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("defaultUpdated", "paymentTerm"),
        errorTitle: masterDataErrorTitle("action"),
        errorFallback: masterDataFallback("defaultUpdate", "paymentTerm"),
      })
    ),
  }
}

export function usePaymentMethodsQuery(params: {
  pageNumber: number
  pageSize?: number
  keyword?: string
  category?: string | null
  isActive?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchPaymentMethods(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        Category: params.category || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function usePaymentMethodMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: searchPaymentMethodsQueryKey() })
    void invalidateMasterDataLookupCache(queryClient, "paymentMethods")
  }

  return {
    create: useCreatePaymentMethod(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("created", "paymentMethod"),
        errorTitle: masterDataErrorTitle("create"),
        errorFallback: masterDataFallback("create", "paymentMethod"),
      })
    ),
    update: useUpdatePaymentMethod(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("updated", "paymentMethod"),
        errorTitle: masterDataErrorTitle("update"),
        errorFallback: masterDataFallback("update", "paymentMethod"),
      })
    ),
    remove: useDeletePaymentMethod(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("deleted", "paymentMethod"),
        errorTitle: masterDataErrorTitle("delete"),
        errorFallback: masterDataFallback("delete", "paymentMethod"),
      })
    ),
    activate: useActivatePaymentMethod(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("activated", "paymentMethod"),
        errorTitle: masterDataErrorTitle("action"),
        errorFallback: masterDataFallback("activate", "paymentMethod"),
      })
    ),
    deactivate: useDeactivatePaymentMethod(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("deactivated", "paymentMethod"),
        errorTitle: masterDataErrorTitle("action"),
        errorFallback: masterDataFallback("deactivate", "paymentMethod"),
      })
    ),
    setDefault: useSetDefaultPaymentMethod(
      paymentMutationOpts({
        invalidate,
        successTitle: masterDataSuccess("defaultUpdated", "paymentMethod"),
        errorTitle: masterDataErrorTitle("action"),
        errorFallback: masterDataFallback("defaultUpdate", "paymentMethod"),
      })
    ),
  }
}
