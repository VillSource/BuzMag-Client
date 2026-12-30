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
import { orgToast } from "@/hooks/org-toast"
import { formatOrgError, parseOrgPaged } from "@/lib/organization/org-api-parsers"

export interface CostCenterFilters {
  pageNumber: number
  pageSize: number
  keyword: string
  legalEntityRefId: string
  functionType: string
  statusFilter: "all" | "active" | "inactive"
  postingFilter: "all" | "open" | "blocked"
}

function notifyError(titleKey: string, error: unknown, fallbackKey: string) {
  toast.add({
    type: "error",
    title: orgToast(`errors.${titleKey}`),
    description: formatOrgError(error, orgToast(`fallback.${fallbackKey}`)),
  })
}

export function useOrgCostCentersQuery(filters: CostCenterFilters) {
  const query = useSearchCostCenters({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Keyword: filters.keyword.trim() || undefined,
      LegalEntityRefId: filters.legalEntityRefId === "all" ? undefined : filters.legalEntityRefId,
      FunctionType: filters.functionType === "all" ? undefined : filters.functionType,
      IsActive: filters.statusFilter === "all" ? undefined : filters.statusFilter === "active",
      IsPostingBlocked:
        filters.postingFilter === "all" ? undefined : filters.postingFilter === "blocked",
    },
  })
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )
  return { ...query, paged }
}

export function useOrgCostCenterDetailQuery(refId: string | null) {
  return useGetCostCenter({ path: { refId: refId ?? "" } }, { query: { enabled: Boolean(refId) } })
}

function useCostCenterControls(invalidate: (refId?: string) => void) {
  const activate = useActivateCostCenter({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.costCenterActivated") })
      },
      onError: (e) => notifyError("activationFailed", e, "activateCostCenter"),
    },
  })
  const deactivate = useDeactivateCostCenter({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.costCenterDeactivated") })
      },
      onError: (e) => notifyError("deactivationFailed", e, "deactivateCostCenter"),
    },
  })
  const block = useBlockCostCenterPosting({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.postingBlocked") })
      },
      onError: (e) => notifyError("blockFailed", e, "blockPosting"),
    },
  })
  const unblock = useUnblockCostCenterPosting({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.postingUnblocked") })
      },
      onError: (e) => notifyError("unblockFailed", e, "unblockPosting"),
    },
  })
  return {
    activateCostCenter: (refId: string) => activate.mutateAsync({ path: { refId } }),
    deactivateCostCenter: (refId: string) => deactivate.mutateAsync({ path: { refId } }),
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
        toast.add({ type: "success", title: orgToast("success.costCenterCreated") })
      },
      onError: (e) => notifyError("createFailed", e, "createCostCenter"),
    },
  })
  const update = useUpdateCostCenter({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.costCenterUpdated") })
      },
      onError: (e) => notifyError("updateFailed", e, "updateCostCenter"),
    },
  })
  const remove = useDeleteCostCenter({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.costCenterDeleted") })
      },
      onError: (e) => notifyError("deleteFailed", e, "deleteCostCenter"),
    },
  })
  const controls = useCostCenterControls(invalidate)

  return {
    createCostCenter: (body: CreateCostCenterRequest) => create.mutateAsync({ body }),
    isCreating: create.isPending,
    updateCostCenter: (refId: string, body: UpdateCostCenterRequest) =>
      update.mutateAsync({ path: { refId }, body }),
    isUpdating: update.isPending,
    deleteCostCenter: (refId: string) => remove.mutateAsync({ path: { refId } }),
    isDeleting: remove.isPending,
    ...controls,
  }
}
