import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivateJob } from "@/api/generated/hooks/organizations/useActivateJob"
import { useCreateJob } from "@/api/generated/hooks/organizations/useCreateJob"
import { useDeactivateJob } from "@/api/generated/hooks/organizations/useDeactivateJob"
import { useDeleteJob } from "@/api/generated/hooks/organizations/useDeleteJob"
import { getJobQueryKey, useGetJob } from "@/api/generated/hooks/organizations/useGetJob"
import { getJobLookupsQueryKey } from "@/api/generated/hooks/organizations/useGetJobLookups"
import { lookupJobsQueryKey } from "@/api/generated/hooks/organizations/useLookupJobs"
import {
  searchJobsQueryKey,
  useSearchJobs,
} from "@/api/generated/hooks/organizations/useSearchJobs"
import { useUpdateJob } from "@/api/generated/hooks/organizations/useUpdateJob"
import type { CreateJobRequest } from "@/api/generated/types/CreateJobRequest"
import type { UpdateJobRequest } from "@/api/generated/types/UpdateJobRequest"
import { toast } from "@/components/ui/toast"
import { orgToast } from "@/hooks/org-toast"
import { formatOrgError, parseOrgPaged } from "@/lib/organization/org-api-parsers"

export interface JobFilters {
  pageNumber: number
  pageSize: number
  keyword: string
  familyRefId: string
  jobGradeRefId: string
  statusFilter: "all" | "active" | "inactive"
}

function notifyError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatOrgError(error, fallback),
  })
}

export function useOrgJobsQuery(filters: JobFilters) {
  const query = useSearchJobs({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Keyword: filters.keyword.trim() || undefined,
      FamilyRefId: filters.familyRefId === "all" ? undefined : filters.familyRefId,
      JobGradeRefId: filters.jobGradeRefId === "all" ? undefined : filters.jobGradeRefId,
      IsActive: filters.statusFilter === "all" ? undefined : filters.statusFilter === "active",
    },
  })
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )
  return { ...query, paged }
}

export function useOrgJobDetailQuery(refId: string | null) {
  return useGetJob({ path: { refId: refId ?? "" } }, { query: { enabled: Boolean(refId) } })
}

export function useOrgJobMutations() {
  const queryClient = useQueryClient()

  const invalidateAll = React.useCallback(
    (refId?: string) => {
      void queryClient.invalidateQueries({ queryKey: searchJobsQueryKey() })
      void queryClient.invalidateQueries({ queryKey: lookupJobsQueryKey() })
      void queryClient.invalidateQueries({ queryKey: getJobLookupsQueryKey() })
      if (refId) {
        void queryClient.invalidateQueries({
          queryKey: getJobQueryKey({ path: { refId } }),
        })
      }
    },
    [queryClient]
  )

  const createMutation = useCreateJob({
    mutation: {
      onSuccess: () => {
        invalidateAll()
        toast.add({ type: "success", title: orgToast("success.jobCreated") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.createFailed"), err, orgToast("fallback.createJob")),
    },
  })

  const updateMutation = useUpdateJob({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobUpdated") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.updateFailed"), err, orgToast("fallback.updateJob")),
    },
  })

  const activateMutation = useActivateJob({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobActivated") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.activationFailed"), err, orgToast("fallback.activateJob")),
    },
  })

  const deactivateMutation = useDeactivateJob({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobDeactivated") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.deactivationFailed"), err, orgToast("fallback.deactivateJob")),
    },
  })

  const deleteMutation = useDeleteJob({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobDeleted") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.deleteFailed"), err, orgToast("fallback.deleteJob")),
    },
  })

  return {
    createJob: (body: CreateJobRequest) => createMutation.mutateAsync({ body }),
    isCreating: createMutation.isPending,
    updateJob: (refId: string, body: UpdateJobRequest) =>
      updateMutation.mutateAsync({ path: { refId }, body }),
    isUpdating: updateMutation.isPending,
    activateJob: (refId: string) => activateMutation.mutateAsync({ path: { refId } }),
    deactivateJob: (refId: string) => deactivateMutation.mutateAsync({ path: { refId } }),
    deleteJob: (refId: string) => deleteMutation.mutateAsync({ path: { refId } }),
    isDeleting: deleteMutation.isPending,
  }
}
