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
          notifyMasterDataSuccess("Payment term created")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Create failed", err, "Failed to create payment term."),
      },
    }),
    update: useUpdatePaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Payment term updated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Update failed", err, "Failed to update payment term."),
      },
    }),
    remove: useDeletePaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Payment term deleted")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Delete failed", err, "Failed to delete payment term."),
      },
    }),
    activate: useActivatePaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Payment term activated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to activate payment term."),
      },
    }),
    deactivate: useDeactivatePaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Payment term deactivated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to deactivate payment term."),
      },
    }),
    setDefault: useSetDefaultPaymentTerm({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Default payment term updated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to set default payment term."),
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
          notifyMasterDataSuccess("Payment method created")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Create failed", err, "Failed to create payment method."),
      },
    }),
    update: useUpdatePaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Payment method updated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Update failed", err, "Failed to update payment method."),
      },
    }),
    remove: useDeletePaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Payment method deleted")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Delete failed", err, "Failed to delete payment method."),
      },
    }),
    activate: useActivatePaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Payment method activated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to activate payment method."),
      },
    }),
    deactivate: useDeactivatePaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Payment method deactivated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to deactivate payment method."),
      },
    }),
    setDefault: useSetDefaultPaymentMethod({
      mutation: {
        onSuccess: () => {
          notifyMasterDataSuccess("Default payment method updated")
          invalidate()
        },
        onError: (err) =>
          notifyMasterDataError("Action failed", err, "Failed to set default payment method."),
      },
    }),
  }
}
