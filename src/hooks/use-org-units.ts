import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivateOrganizationUnit } from "@/api/generated/hooks/organizations/useActivateOrganizationUnit"
import { useAssignOrganizationUnitManagerPosition } from "@/api/generated/hooks/organizations/useAssignOrganizationUnitManagerPosition"
import { useCreateOrganizationUnit } from "@/api/generated/hooks/organizations/useCreateOrganizationUnit"
import { useDeactivateOrganizationUnit } from "@/api/generated/hooks/organizations/useDeactivateOrganizationUnit"
import { useDeleteOrganizationUnit } from "@/api/generated/hooks/organizations/useDeleteOrganizationUnit"
import {
  getOrganizationTreeQueryKey,
  useGetOrganizationTree,
} from "@/api/generated/hooks/organizations/useGetOrganizationTree"
import {
  getOrganizationUnitQueryKey,
  useGetOrganizationUnit,
} from "@/api/generated/hooks/organizations/useGetOrganizationUnit"
import {
  getOrganizationUnitLeadershipChainQueryKey,
  useGetOrganizationUnitLeadershipChain,
} from "@/api/generated/hooks/organizations/useGetOrganizationUnitLeadershipChain"
import { lookupOrgUnitsQueryKey } from "@/api/generated/hooks/organizations/useLookupOrgUnits"
import { useMoveOrganizationUnit } from "@/api/generated/hooks/organizations/useMoveOrganizationUnit"
import {
  searchOrganizationUnitsQueryKey,
  useSearchOrganizationUnits,
} from "@/api/generated/hooks/organizations/useSearchOrganizationUnits"
import { useUpdateOrganizationUnit } from "@/api/generated/hooks/organizations/useUpdateOrganizationUnit"
import type { AssignManagerPositionRequest } from "@/api/generated/types/AssignManagerPositionRequest"
import type { CreateOrganizationUnitRequest } from "@/api/generated/types/CreateOrganizationUnitRequest"
import type { MoveOrganizationUnitRequest } from "@/api/generated/types/MoveOrganizationUnitRequest"
import type { UpdateOrganizationUnitRequest } from "@/api/generated/types/UpdateOrganizationUnitRequest"
import { toast } from "@/components/ui/toast"
import { orgToast } from "@/hooks/org-toast"
import { formatOrgError, parseOrgPaged } from "@/lib/organization/org-api-parsers"

export interface OrgUnitFilters {
  pageNumber: number
  pageSize: number
  keyword: string
  legalEntityRefId: string
  typeRefId: string
  statusFilter: "all" | "active" | "inactive"
  vacantManagerOnly: boolean
}

function notifyError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatOrgError(error, fallback),
  })
}

export function useOrgUnitsQuery(filters: OrgUnitFilters) {
  const query = useSearchOrganizationUnits({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Keyword: filters.keyword.trim() || undefined,
      LegalEntityRefId: filters.legalEntityRefId === "all" ? undefined : filters.legalEntityRefId,
      TypeRefId: filters.typeRefId === "all" ? undefined : filters.typeRefId,
      IsActive: filters.statusFilter === "all" ? undefined : filters.statusFilter === "active",
      VacantManagerOnly: filters.vacantManagerOnly ? true : undefined,
    },
  })
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )
  return { ...query, paged }
}

export function useOrgTreeQuery(legalEntityRefId: string, activeOnly: boolean) {
  const query = useGetOrganizationTree(
    {
      query: {
        LegalEntityRefId: legalEntityRefId || undefined,
        ActiveOnly: activeOnly ? true : undefined,
      },
    },
    { query: { enabled: Boolean(legalEntityRefId) } }
  )
  const nodes = React.useMemo(() => query.data ?? [], [query.data])
  return { ...query, nodes }
}

export function useOrgUnitDetailQuery(refId: string | null) {
  return useGetOrganizationUnit(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId) } }
  )
}

export function useOrgUnitLeadershipChainQuery(refId: string | null) {
  return useGetOrganizationUnitLeadershipChain(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId) } }
  )
}

function useOrgUnitLifecycle(invalidate: (refId?: string) => void) {
  const activate = useActivateOrganizationUnit({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.organizationUnitActivated") })
      },
      onError: (e) =>
        notifyError(orgToast("errors.activationFailed"), e, orgToast("fallback.activateUnit")),
    },
  })
  const deactivate = useDeactivateOrganizationUnit({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.organizationUnitDeactivated") })
      },
      onError: (e) =>
        notifyError(orgToast("errors.deactivationFailed"), e, orgToast("fallback.deactivateUnit")),
    },
  })
  const remove = useDeleteOrganizationUnit({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.organizationUnitDeleted") })
      },
      onError: (e) =>
        notifyError(
          orgToast("errors.deleteFailed"),
          e,
          orgToast("fallback.deleteOrganizationUnit")
        ),
    },
  })
  return {
    activateUnit: (refId: string) => activate.mutateAsync({ path: { refId } }),
    deactivateUnit: (refId: string) => deactivate.mutateAsync({ path: { refId } }),
    deleteUnit: (refId: string) => remove.mutateAsync({ path: { refId } }),
    isDeleting: remove.isPending,
  }
}

export function useOrgUnitMutations() {
  const queryClient = useQueryClient()
  const invalidate = React.useCallback(
    (refId?: string) => {
      void queryClient.invalidateQueries({
        queryKey: searchOrganizationUnitsQueryKey(),
      })
      void queryClient.invalidateQueries({
        queryKey: getOrganizationTreeQueryKey(),
      })
      void queryClient.invalidateQueries({ queryKey: lookupOrgUnitsQueryKey() })
      if (refId) {
        void queryClient.invalidateQueries({
          queryKey: getOrganizationUnitQueryKey({ path: { refId } }),
        })
        void queryClient.invalidateQueries({
          queryKey: getOrganizationUnitLeadershipChainQueryKey({
            path: { refId },
          }),
        })
      }
    },
    [queryClient]
  )

  const create = useCreateOrganizationUnit({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: orgToast("success.organizationUnitCreated") })
      },
      onError: (e) =>
        notifyError(
          orgToast("errors.createFailed"),
          e,
          orgToast("fallback.createOrganizationUnit")
        ),
    },
  })
  const update = useUpdateOrganizationUnit({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.organizationUnitUpdated") })
      },
      onError: (e) =>
        notifyError(
          orgToast("errors.updateFailed"),
          e,
          orgToast("fallback.updateOrganizationUnit")
        ),
    },
  })
  const move = useMoveOrganizationUnit({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.organizationUnitMoved") })
      },
      onError: (e) =>
        notifyError(orgToast("errors.moveFailed"), e, orgToast("fallback.moveOrganizationUnit")),
    },
  })
  const manager = useAssignOrganizationUnitManagerPosition({
    mutation: {
      onSuccess: (_, v) => {
        invalidate(v.path.refId)
        toast.add({ type: "success", title: orgToast("success.managerPositionUpdated") })
      },
      onError: (e) =>
        notifyError(orgToast("errors.managerUpdateFailed"), e, orgToast("fallback.updateManager")),
    },
  })
  const lifecycle = useOrgUnitLifecycle(invalidate)

  return {
    createUnit: (body: CreateOrganizationUnitRequest) => create.mutateAsync({ body }),
    isCreating: create.isPending,
    updateUnit: (refId: string, body: UpdateOrganizationUnitRequest) =>
      update.mutateAsync({ path: { refId }, body }),
    isUpdating: update.isPending,
    moveUnit: (refId: string, body: MoveOrganizationUnitRequest) =>
      move.mutateAsync({ path: { refId }, body }),
    isMoving: move.isPending,
    assignManager: (refId: string, body: AssignManagerPositionRequest) =>
      manager.mutateAsync({ path: { refId }, body }),
    isAssigningManager: manager.isPending,
    ...lifecycle,
  }
}
