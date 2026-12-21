import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivateJob } from "@/api/generated/hooks/organizations/useActivateJob"
import { useCreateJob } from "@/api/generated/hooks/organizations/useCreateJob"
import { useDeactivateJob } from "@/api/generated/hooks/organizations/useDeactivateJob"
import { useDeleteJob } from "@/api/generated/hooks/organizations/useDeleteJob"
import {
  getJobQueryKey,
  useGetJob,
} from "@/api/generated/hooks/organizations/useGetJob"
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
import {
  formatOrgError,
  parseOrgPaged,
} from "@/lib/organization/org-api-parsers"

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
      FamilyRefId:
        filters.familyRefId === "all" ? undefined : filters.familyRefId,
      JobGradeRefId:
        filters.jobGradeRefId === "all" ? undefined : filters.jobGradeRefId,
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

export function useOrgJobDetailQuery(refId: string | null) {
  return useGetJob(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId) } }
  )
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
        toast.add({ type: "success", title: "Job created" })
      },
      onError: (err) => notifyError("Create failed", err, "Could not create job."),
    },
  })

  const updateMutation = useUpdateJob({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Job updated" })
      },
      onError: (err) => notifyError("Update failed", err, "Could not update job."),
    },
  })

  const activateMutation = useActivateJob({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Job activated" })
      },
      onError: (err) =>
        notifyError("Activation failed", err, "Could not activate job."),
    },
  })

  const deactivateMutation = useDeactivateJob({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Job deactivated" })
      },
      onError: (err) =>
        notifyError("Deactivation failed", err, "Could not deactivate job."),
    },
  })

  const deleteMutation = useDeleteJob({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Job deleted" })
      },
      onError: (err) => notifyError("Delete failed", err, "Could not delete job."),
    },
  })

  return {
    createJob: (body: CreateJobRequest) => createMutation.mutateAsync({ body }),
    isCreating: createMutation.isPending,
    updateJob: (refId: string, body: UpdateJobRequest) =>
      updateMutation.mutateAsync({ path: { refId }, body }),
    isUpdating: updateMutation.isPending,
    activateJob: (refId: string) =>
      activateMutation.mutateAsync({ path: { refId } }),
    deactivateJob: (refId: string) =>
      deactivateMutation.mutateAsync({ path: { refId } }),
    deleteJob: (refId: string) => deleteMutation.mutateAsync({ path: { refId } }),
    isDeleting: deleteMutation.isPending,
  }
}
