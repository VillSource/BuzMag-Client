import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivateCostCenter } from "@/api/generated/hooks/organizations/useActivateCostCenter"
import { useBlockCostCenterPosting } from "@/api/generated/hooks/organizations/useBlockCostCenterPosting"
import { useCreateCostCenter } from "@/api/generated/hooks/organizations/useCreateCostCenter"
import { useDeactivateCostCenter } from "@/api/generated/hooks/organizations/useDeactivateCostCenter"
import { useDeleteCostCenter } from "@/api/generated/hooks/organizations/useDeleteCostCenter"
import {
  getCostCenterQueryKey,
  useGetCostCenter,
} from "@/api/generated/hooks/organizations/useGetCostCenter"
import { lookupCostCentersQueryKey } from "@/api/generated/hooks/organizations/useLookupCostCenters"
import {
  searchCostCentersQueryKey,
  useSearchCostCenters,
} from "@/api/generated/hooks/organizations/useSearchCostCenters"
import { useUnblockCostCenterPosting } from "@/api/generated/hooks/organizations/useUnblockCostCenterPosting"
import { useUpdateCostCenter } from "@/api/generated/hooks/organizations/useUpdateCostCenter"
import type { CreateCostCenterRequest } from "@/api/generated/types/CreateCostCenterRequest"
import type { UpdateCostCenterRequest } from "@/api/generated/types/UpdateCostCenterRequest"
import { toast } from "@/components/ui/toast"
import {
  formatOrgError,
  parseOrgPaged,
} from "@/lib/organization/org-api-parsers"

export interface CostCenterFilters {
  pageNumber: number
  pageSize: number
  keyword: string
  legalEntityRefId: string
  functionType: string
  statusFilter: "all" | "active" | "inactive"
  postingFilter: "all" | "open" | "blocked"
}

function notifyError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatOrgError(error, fallback),
  })
}

export function useOrgCostCentersQuery(filters: CostCenterFilters) {
  const query = useSearchCostCenters({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Keyword: filters.keyword.trim() || undefined,
      LegalEntityRefId:
        filters.legalEntityRefId === "all"
          ? undefined
          : filters.legalEntityRefId,
      FunctionType:
        filters.functionType === "all" ? undefined : filters.functionType,
      IsActive:
        filters.statusFilter === "all"
          ? undefined
          : filters.statusFilter === "active",
      IsPostingBlocked:
        filters.postingFilter === "all"
          ? undefined
          : filters.postingFilter === "blocked",
    },
  })
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )
  return { ...query, paged }
}

export function useOrgCostCenterDetailQuery(refId: string | null) {
  return useGetCostCenter(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId) } }
  )
}

function useCostCenterControls(invalidate: (refId?: string) => void) {
  const activate = useActivateCostCenter({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: "Cost center activated" })
      },
      onError: (e) =>
        notifyError("Activation failed", e, "Could not activate cost center."),
    },
  })
  const deactivate = useDeactivateCostCenter({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: "Cost center deactivated" })
      },
      onError: (e) =>
        notifyError("Deactivation failed", e, "Could not deactivate cost center."),
    },
  })
  const block = useBlockCostCenterPosting({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: "Posting blocked" })
      },
      onError: (e) =>
        notifyError("Block failed", e, "Could not block posting."),
    },
  })
  const unblock = useUnblockCostCenterPosting({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: "Posting unblocked" })
      },
      onError: (e) =>
        notifyError("Unblock failed", e, "Could not unblock posting."),
    },
  })
  return {
    activateCostCenter: (refId: string) =>
      activate.mutateAsync({ path: { refId } }),
    deactivateCostCenter: (refId: string) =>
      deactivate.mutateAsync({ path: { refId } }),
    blockPosting: (refId: string) => block.mutateAsync({ path: { refId } }),
    unblockPosting: (refId: string) => unblock.mutateAsync({ path: { refId } }),
  }
}

export function useOrgCostCenterMutations() {
  const queryClient = useQueryClient()
  const invalidate = React.useCallback(
    (refId?: string) => {
      void queryClient.invalidateQueries({
        queryKey: searchCostCentersQueryKey(),
      })
      void queryClient.invalidateQueries({
        queryKey: lookupCostCentersQueryKey(),
      })
      if (refId) {
        void queryClient.invalidateQueries({
          queryKey: getCostCenterQueryKey({ path: { refId } }),
        })
      }
    },
    [queryClient]
  )

  const create = useCreateCostCenter({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Cost center created" })
      },
      onError: (e) =>
        notifyError("Create failed", e, "Could not create cost center."),
    },
  })
  const update = useUpdateCostCenter({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: "Cost center updated" })
      },
      onError: (e) =>
        notifyError("Update failed", e, "Could not update cost center."),
    },
  })
  const remove = useDeleteCostCenter({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: "Cost center deleted" })
      },
      onError: (e) =>
        notifyError("Delete failed", e, "Could not delete cost center."),
    },
  })
  const controls = useCostCenterControls(invalidate)

  return {
    createCostCenter: (body: CreateCostCenterRequest) =>
      create.mutateAsync({ body }),
    isCreating: create.isPending,
    updateCostCenter: (refId: string, body: UpdateCostCenterRequest) =>
      update.mutateAsync({ path: { refId }, body }),
    isUpdating: update.isPending,
    deleteCostCenter: (refId: string) =>
      remove.mutateAsync({ path: { refId } }),
    isDeleting: remove.isPending,
    ...controls,
  }
}
