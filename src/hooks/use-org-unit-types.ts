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
import {
  formatOrgError,
  parseOrgPaged,
} from "@/lib/organization/org-api-parsers"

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
      IsActive:
        filters.statusFilter === "all"
          ? undefined
          : filters.statusFilter === "active",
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
        toast.add({ type: "success", title: "Unit type created" })
      },
      onError: (err) =>
        notifyError("Create failed", err, "Could not create unit type."),
    },
  })

  const updateMutation = useUpdateOrganizationUnitType({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Unit type updated" })
      },
      onError: (err) =>
        notifyError("Update failed", err, "Could not update unit type."),
    },
  })

  const activateMutation = useActivateOrganizationUnitType({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Unit type activated" })
      },
      onError: (err) =>
        notifyError("Activation failed", err, "Could not activate unit type."),
    },
  })

  const deactivateMutation = useDeactivateOrganizationUnitType({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Unit type deactivated" })
      },
      onError: (err) =>
        notifyError(
          "Deactivation failed",
          err,
          "Could not deactivate unit type."
        ),
    },
  })

  const deleteMutation = useDeleteOrganizationUnitType({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Unit type deleted" })
      },
      onError: (err) =>
        notifyError("Delete failed", err, "Could not delete unit type."),
    },
  })

  return {
    createUnitType: (body: CreateOrganizationUnitTypeRequest) =>
      createMutation.mutateAsync({ body }),
    isCreating: createMutation.isPending,
    updateUnitType: (refId: string, body: UpdateOrganizationUnitTypeRequest) =>
      updateMutation.mutateAsync({ path: { refId }, body }),
    isUpdating: updateMutation.isPending,
    activateUnitType: (refId: string) =>
      activateMutation.mutateAsync({ path: { refId } }),
    deactivateUnitType: (refId: string) =>
      deactivateMutation.mutateAsync({ path: { refId } }),
    deleteUnitType: (refId: string) =>
      deleteMutation.mutateAsync({ path: { refId } }),
    isDeleting: deleteMutation.isPending,
  }
}
