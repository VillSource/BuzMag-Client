import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivatePosition } from "@/api/generated/hooks/organizations/useActivatePosition"
import { useCreatePosition } from "@/api/generated/hooks/organizations/useCreatePosition"
import { useDeactivatePosition } from "@/api/generated/hooks/organizations/useDeactivatePosition"
import { useDeletePosition } from "@/api/generated/hooks/organizations/useDeletePosition"
import {
  getPositionQueryKey,
  useGetPosition,
} from "@/api/generated/hooks/organizations/useGetPosition"
import { getPositionLookupsQueryKey } from "@/api/generated/hooks/organizations/useGetPositionLookups"
import {
  getPositionReportingChainQueryKey,
  useGetPositionReportingChain,
} from "@/api/generated/hooks/organizations/useGetPositionReportingChain"
import {
  getPositionSubtreeQueryKey,
  useGetPositionSubtree,
} from "@/api/generated/hooks/organizations/useGetPositionSubtree"
import {
  getPositionVacancyStatusQueryKey,
  useGetPositionVacancyStatus,
} from "@/api/generated/hooks/organizations/useGetPositionVacancyStatus"
import { lookupPositionsQueryKey } from "@/api/generated/hooks/organizations/useLookupPositions"
import {
  searchPositionsQueryKey,
  useSearchPositions,
} from "@/api/generated/hooks/organizations/useSearchPositions"
import { useUpdatePosition } from "@/api/generated/hooks/organizations/useUpdatePosition"
import type { CreatePositionRequest } from "@/api/generated/types/CreatePositionRequest"
import type { UpdatePositionRequest } from "@/api/generated/types/UpdatePositionRequest"
import { toast } from "@/components/ui/toast"
import {
  formatOrgError,
  parseOrgPaged,
} from "@/lib/organization/org-api-parsers"

export interface PositionFilters {
  pageNumber: number
  pageSize: number
  keyword: string
  legalEntityRefId: string
  orgUnitRefId: string
  jobRefId: string
  jobGradeRefId: string
  statusFilter: "all" | "active" | "inactive"
  leadershipFilter: "all" | "leadership" | "non-leadership"
}

function notifyError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatOrgError(error, fallback),
  })
}

export function useOrgPositionsQuery(filters: PositionFilters) {
  const query = useSearchPositions({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Keyword: filters.keyword.trim() || undefined,
      LegalEntityRefId:
        filters.legalEntityRefId === "all"
          ? undefined
          : filters.legalEntityRefId,
      OrgUnitRefId:
        filters.orgUnitRefId === "all" ? undefined : filters.orgUnitRefId,
      JobRefId: filters.jobRefId === "all" ? undefined : filters.jobRefId,
      JobGradeRefId:
        filters.jobGradeRefId === "all" ? undefined : filters.jobGradeRefId,
      IsActive:
        filters.statusFilter === "all"
          ? undefined
          : filters.statusFilter === "active",
      IsLeadership:
        filters.leadershipFilter === "all"
          ? undefined
          : filters.leadershipFilter === "leadership",
    },
  })
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )
  return { ...query, paged }
}

export function useOrgPositionDetailQuery(refId: string | null) {
  return useGetPosition(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId) } }
  )
}

export function useOrgPositionReportingChainQuery(refId: string | null) {
  return useGetPositionReportingChain(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId) } }
  )
}

export function useOrgPositionSubtreeQuery(refId: string | null) {
  return useGetPositionSubtree(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId) } }
  )
}

export function useOrgPositionVacancyQuery(options: {
  legalEntityRefId: string
  orgUnitRefId?: string
  activeOnly?: boolean
}) {
  const query = useGetPositionVacancyStatus(
    {
      query: {
        LegalEntityRefId: options.legalEntityRefId,
        OrgUnitRefId:
          options.orgUnitRefId && options.orgUnitRefId !== "all"
            ? options.orgUnitRefId
            : undefined,
        ActiveOnly: options.activeOnly,
      },
    },
    { query: { enabled: Boolean(options.legalEntityRefId) } }
  )
  const items = React.useMemo(() => query.data ?? [], [query.data])
  return { ...query, items }
}

export function useOrgPositionMutations() {
  const queryClient = useQueryClient()

  const invalidateAll = React.useCallback(
    (refId?: string) => {
      void queryClient.invalidateQueries({ queryKey: searchPositionsQueryKey() })
      void queryClient.invalidateQueries({ queryKey: lookupPositionsQueryKey() })
      void queryClient.invalidateQueries({
        queryKey: getPositionLookupsQueryKey(),
      })
      void queryClient.invalidateQueries({
        queryKey: getPositionVacancyStatusQueryKey({
          query: { LegalEntityRefId: "" },
        }).slice(0, 1),
      })
      if (refId) {
        void queryClient.invalidateQueries({
          queryKey: getPositionQueryKey({ path: { refId } }),
        })
        void queryClient.invalidateQueries({
          queryKey: getPositionReportingChainQueryKey({ path: { refId } }),
        })
        void queryClient.invalidateQueries({
          queryKey: getPositionSubtreeQueryKey({ path: { refId } }),
        })
      }
    },
    [queryClient]
  )

  const createMutation = useCreatePosition({
    mutation: {
      onSuccess: () => {
        invalidateAll()
        toast.add({ type: "success", title: "Position created" })
      },
      onError: (err) =>
        notifyError("Create failed", err, "Could not create position."),
    },
  })

  const updateMutation = useUpdatePosition({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Position updated" })
      },
      onError: (err) =>
        notifyError("Update failed", err, "Could not update position."),
    },
  })

  const activateMutation = useActivatePosition({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Position activated" })
      },
      onError: (err) =>
        notifyError("Activation failed", err, "Could not activate position."),
    },
  })

  const deactivateMutation = useDeactivatePosition({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Position deactivated" })
      },
      onError: (err) =>
        notifyError(
          "Deactivation failed",
          err,
          "Could not deactivate position."
        ),
    },
  })

  const deleteMutation = useDeletePosition({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Position deleted" })
      },
      onError: (err) =>
        notifyError("Delete failed", err, "Could not delete position."),
    },
  })

  return {
    createPosition: (body: CreatePositionRequest) =>
      createMutation.mutateAsync({ body }),
    isCreating: createMutation.isPending,
    updatePosition: (refId: string, body: UpdatePositionRequest) =>
      updateMutation.mutateAsync({ path: { refId }, body }),
    isUpdating: updateMutation.isPending,
    activatePosition: (refId: string) =>
      activateMutation.mutateAsync({ path: { refId } }),
    deactivatePosition: (refId: string) =>
      deactivateMutation.mutateAsync({ path: { refId } }),
    deletePosition: (refId: string) =>
      deleteMutation.mutateAsync({ path: { refId } }),
    isDeleting: deleteMutation.isPending,
  }
}
