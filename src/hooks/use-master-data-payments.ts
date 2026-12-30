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

export function usePaymentTermMutations() {
  const queryClient = useQueryClient()
  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: searchPaymentTermsQueryKey() })
    void invalidateMasterDataLookupCache(queryClient, "paymentTerms")
  }

  return {
    create: useCreatePaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("created", "paymentTerm"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("create"),
            err,
            masterDataFallback("create", "paymentTerm")
          ),
      },
    }),
    update: useUpdatePaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("updated", "paymentTerm"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("update"),
            err,
            masterDataFallback("update", "paymentTerm")
          ),
      },
    }),
    remove: useDeletePaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deleted", "paymentTerm"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("delete"),
            err,
            masterDataFallback("delete", "paymentTerm")
          ),
      },
    }),
    activate: useActivatePaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("activated", "paymentTerm"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("activate", "paymentTerm")
          ),
      },
    }),
    deactivate: useDeactivatePaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deactivated", "paymentTerm"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("deactivate", "paymentTerm")
          ),
      },
    }),
    setDefault: useSetDefaultPaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("defaultUpdated", "paymentTerm"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("defaultUpdate", "paymentTerm")
          ),
      },
    }),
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
    create: useCreatePaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("created", "paymentMethod"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("create"),
            err,
            masterDataFallback("create", "paymentMethod")
          ),
      },
    }),
    update: useUpdatePaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("updated", "paymentMethod"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("update"),
            err,
            masterDataFallback("update", "paymentMethod")
          ),
      },
    }),
    remove: useDeletePaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deleted", "paymentMethod"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("delete"),
            err,
            masterDataFallback("delete", "paymentMethod")
          ),
      },
    }),
    activate: useActivatePaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("activated", "paymentMethod"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("activate", "paymentMethod")
          ),
      },
    }),
    deactivate: useDeactivatePaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("deactivated", "paymentMethod"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("deactivate", "paymentMethod")
          ),
      },
    }),
    setDefault: useSetDefaultPaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess(masterDataSuccess("defaultUpdated", "paymentMethod"))
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError(
            masterDataErrorTitle("action"),
            err,
            masterDataFallback("defaultUpdate", "paymentMethod")
          ),
      },
    }),
  }
}
