import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivateOrganizationUnitType } from "@/api/generated/hooks/organizations/useActivateOrganizationUnitType"
import { useCreateOrganizationUnitType } from "@/api/generated/hooks/organizations/useCreateOrganizationUnitType"
import { useDeactivateOrganizationUnitType } from "@/api/generated/hooks/organizations/useDeactivateOrganizationUnitType"
import { useDeleteOrganizationUnitType } from "@/api/generated/hooks/organizations/useDeleteOrganizationUnitType"
import {
  getOrganizationUnitTypeQueryKey,
  useGetOrganizationUnitType,
} from "@/api/generated/hooks/organizations/useGetOrganizationUnitType"
import { getOrganizationUnitTypeLookupsQueryKey } from "@/api/generated/hooks/organizations/useGetOrganizationUnitTypeLookups"
import { lookupOrgUnitTypesQueryKey } from "@/api/generated/hooks/organizations/useLookupOrgUnitTypes"
import {
  searchOrganizationUnitTypesQueryKey,
  useSearchOrganizationUnitTypes,
} from "@/api/generated/hooks/organizations/useSearchOrganizationUnitTypes"
import { useUpdateOrganizationUnitType } from "@/api/generated/hooks/organizations/useUpdateOrganizationUnitType"
import type { CreateOrganizationUnitTypeRequest } from "@/api/generated/types/CreateOrganizationUnitTypeRequest"
import type { UpdateOrganizationUnitTypeRequest } from "@/api/generated/types/UpdateOrganizationUnitTypeRequest"
import { toast } from "@/components/ui/toast"
import { orgToast } from "@/hooks/org-toast"
import { formatOrgError, parseOrgPaged } from "@/lib/organization/org-api-parsers"

export interface UnitTypeFilters {
  pageNumber: number
  pageSize: number
  keyword: string
  statusFilter: "all" | "active" | "inactive"
}

function notifyError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatOrgError(error, fallback),
  })
}

export function useOrgUnitTypesQuery(filters: UnitTypeFilters) {
  const query = useSearchOrganizationUnitTypes({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Keyword: filters.keyword.trim() || undefined,
      IsActive: filters.statusFilter === "all" ? undefined : filters.statusFilter === "active",
    },
  })
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )
  return { ...query, paged }
}

export function useOrgUnitTypeDetailQuery(refId: string | null) {
  return useGetOrganizationUnitType(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId) } }
  )
}

export function useOrgUnitTypeMutations() {
  const queryClient = useQueryClient()

  const invalidateAll = React.useCallback(
    (refId?: string) => {
      void queryClient.invalidateQueries({
        queryKey: searchOrganizationUnitTypesQueryKey(),
      })
      void queryClient.invalidateQueries({
        queryKey: lookupOrgUnitTypesQueryKey(),
      })
      void queryClient.invalidateQueries({
        queryKey: getOrganizationUnitTypeLookupsQueryKey(),
      })
      if (refId) {
        void queryClient.invalidateQueries({
          queryKey: getOrganizationUnitTypeQueryKey({ path: { refId } }),
        })
      }
    },
    [queryClient]
  )

  const createMutation = useCreateOrganizationUnitType({
    mutation: {
      onSuccess: () => {
        invalidateAll()
        toast.add({ type: "success", title: orgToast("success.unitTypeCreated") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.createFailed"), err, orgToast("fallback.createUnitType")),
    },
  })

  const updateMutation = useUpdateOrganizationUnitType({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.unitTypeUpdated") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.updateFailed"), err, orgToast("fallback.updateUnitType")),
    },
  })

  const activateMutation = useActivateOrganizationUnitType({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.unitTypeActivated") })
      },
      onError: (err) =>
        notifyError(
          orgToast("errors.activationFailed"),
          err,
          orgToast("fallback.activateUnitType")
        ),
    },
  })

  const deactivateMutation = useDeactivateOrganizationUnitType({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.unitTypeDeactivated") })
      },
      onError: (err) =>
        notifyError(
          orgToast("errors.deactivationFailed"),
          err,
          orgToast("fallback.deactivateUnitType")
        ),
    },
  })

  const deleteMutation = useDeleteOrganizationUnitType({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.unitTypeDeleted") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.deleteFailed"), err, orgToast("fallback.deleteUnitType")),
    },
  })

  return {
    createUnitType: (body: CreateOrganizationUnitTypeRequest) =>
      createMutation.mutateAsync({ body }),
    isCreating: createMutation.isPending,
    updateUnitType: (refId: string, body: UpdateOrganizationUnitTypeRequest) =>
      updateMutation.mutateAsync({ path: { refId }, body }),
    isUpdating: updateMutation.isPending,
    activateUnitType: (refId: string) => activateMutation.mutateAsync({ path: { refId } }),
    deactivateUnitType: (refId: string) => deactivateMutation.mutateAsync({ path: { refId } }),
    deleteUnitType: (refId: string) => deleteMutation.mutateAsync({ path: { refId } }),
    isDeleting: deleteMutation.isPending,
  }
}
