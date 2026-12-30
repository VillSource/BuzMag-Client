import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivateJobFamily } from "@/api/generated/hooks/organizations/useActivateJobFamily"
import { useActivateJobGrade } from "@/api/generated/hooks/organizations/useActivateJobGrade"
import { useCreateJobFamily } from "@/api/generated/hooks/organizations/useCreateJobFamily"
import { useCreateJobGrade } from "@/api/generated/hooks/organizations/useCreateJobGrade"
import { useDeactivateJobFamily } from "@/api/generated/hooks/organizations/useDeactivateJobFamily"
import { useDeactivateJobGrade } from "@/api/generated/hooks/organizations/useDeactivateJobGrade"
import { useDeleteJobFamily } from "@/api/generated/hooks/organizations/useDeleteJobFamily"
import { useDeleteJobGrade } from "@/api/generated/hooks/organizations/useDeleteJobGrade"
import {
  getJobFamilyQueryKey,
  useGetJobFamily,
} from "@/api/generated/hooks/organizations/useGetJobFamily"
import { getJobFamilyLookupsQueryKey } from "@/api/generated/hooks/organizations/useGetJobFamilyLookups"
import {
  getJobGradeQueryKey,
  useGetJobGrade,
} from "@/api/generated/hooks/organizations/useGetJobGrade"
import { getJobGradeLookupsQueryKey } from "@/api/generated/hooks/organizations/useGetJobGradeLookups"
import { lookupJobFamiliesQueryKey } from "@/api/generated/hooks/organizations/useLookupJobFamilies"
import { lookupJobGradesQueryKey } from "@/api/generated/hooks/organizations/useLookupJobGrades"
import {
  searchJobFamiliesQueryKey,
  useSearchJobFamilies,
} from "@/api/generated/hooks/organizations/useSearchJobFamilies"
import {
  searchJobGradesQueryKey,
  useSearchJobGrades,
} from "@/api/generated/hooks/organizations/useSearchJobGrades"
import { useUpdateJobFamily } from "@/api/generated/hooks/organizations/useUpdateJobFamily"
import { useUpdateJobGrade } from "@/api/generated/hooks/organizations/useUpdateJobGrade"
import type { CreateJobFamilyRequest } from "@/api/generated/types/CreateJobFamilyRequest"
import type { CreateJobGradeRequest } from "@/api/generated/types/CreateJobGradeRequest"
import type { UpdateJobFamilyRequest } from "@/api/generated/types/UpdateJobFamilyRequest"
import type { UpdateJobGradeRequest } from "@/api/generated/types/UpdateJobGradeRequest"
import { toast } from "@/components/ui/toast"
import { orgToast } from "@/hooks/org-toast"
import { formatOrgError, parseOrgPaged } from "@/lib/organization/org-api-parsers"

export interface JobCatalogFilters {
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

export function useOrgJobFamiliesQuery(filters: JobCatalogFilters) {
  const query = useSearchJobFamilies({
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

export function useOrgJobFamilyDetailQuery(refId: string | null) {
  return useGetJobFamily({ path: { refId: refId ?? "" } }, { query: { enabled: Boolean(refId) } })
}

export function useOrgJobFamilyMutations() {
  const queryClient = useQueryClient()
  const invalidate = React.useCallback(
    (refId?: string) => {
      void queryClient.invalidateQueries({ queryKey: searchJobFamiliesQueryKey() })
      void queryClient.invalidateQueries({ queryKey: lookupJobFamiliesQueryKey() })
      void queryClient.invalidateQueries({ queryKey: getJobFamilyLookupsQueryKey() })
      if (refId) {
        void queryClient.invalidateQueries({
          queryKey: getJobFamilyQueryKey({ path: { refId } }),
        })
      }
    },
    [queryClient]
  )

  const createMut = useCreateJobFamily({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: orgToast("success.jobFamilyCreated") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.createFailed"), err, orgToast("fallback.createJobFamily")),
    },
  })
  const updateMut = useUpdateJobFamily({
    mutation: {
      onSuccess: (_, vars) => {
        invalidate(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobFamilyUpdated") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.updateFailed"), err, orgToast("fallback.updateJobFamily")),
    },
  })
  const activateMut = useActivateJobFamily({
    mutation: {
      onSuccess: (_, vars) => {
        invalidate(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobFamilyActivated") })
      },
      onError: (err) =>
        notifyError(
          orgToast("errors.activationFailed"),
          err,
          orgToast("fallback.activateJobFamily")
        ),
    },
  })
  const deactivateMut = useDeactivateJobFamily({
    mutation: {
      onSuccess: (_, vars) => {
        invalidate(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobFamilyDeactivated") })
      },
      onError: (err) =>
        notifyError(
          orgToast("errors.deactivationFailed"),
          err,
          orgToast("fallback.deactivateJobFamily")
        ),
    },
  })
  const deleteMut = useDeleteJobFamily({
    mutation: {
      onSuccess: (_, vars) => {
        invalidate(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobFamilyDeleted") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.deleteFailed"), err, orgToast("fallback.deleteJobFamily")),
    },
  })

  return {
    createFamily: (body: CreateJobFamilyRequest) => createMut.mutateAsync({ body }),
    isCreating: createMut.isPending,
    updateFamily: (refId: string, body: UpdateJobFamilyRequest) =>
      updateMut.mutateAsync({ path: { refId }, body }),
    isUpdating: updateMut.isPending,
    activateFamily: (refId: string) => activateMut.mutateAsync({ path: { refId } }),
    deactivateFamily: (refId: string) => deactivateMut.mutateAsync({ path: { refId } }),
    deleteFamily: (refId: string) => deleteMut.mutateAsync({ path: { refId } }),
    isDeleting: deleteMut.isPending,
  }
}

export function useOrgJobGradesQuery(filters: JobCatalogFilters) {
  const query = useSearchJobGrades({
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

export function useOrgJobGradeDetailQuery(refId: string | null) {
  return useGetJobGrade({ path: { refId: refId ?? "" } }, { query: { enabled: Boolean(refId) } })
}

export function useOrgJobGradeMutations() {
  const queryClient = useQueryClient()
  const invalidate = React.useCallback(
    (refId?: string) => {
      void queryClient.invalidateQueries({ queryKey: searchJobGradesQueryKey() })
      void queryClient.invalidateQueries({ queryKey: lookupJobGradesQueryKey() })
      void queryClient.invalidateQueries({ queryKey: getJobGradeLookupsQueryKey() })
      if (refId) {
        void queryClient.invalidateQueries({
          queryKey: getJobGradeQueryKey({ path: { refId } }),
        })
      }
    },
    [queryClient]
  )

  const createMut = useCreateJobGrade({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: orgToast("success.jobGradeCreated") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.createFailed"), err, orgToast("fallback.createJobGrade")),
    },
  })
  const updateMut = useUpdateJobGrade({
    mutation: {
      onSuccess: (_, vars) => {
        invalidate(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobGradeUpdated") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.updateFailed"), err, orgToast("fallback.updateJobGrade")),
    },
  })
  const activateMut = useActivateJobGrade({
    mutation: {
      onSuccess: (_, vars) => {
        invalidate(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobGradeActivated") })
      },
      onError: (err) =>
        notifyError(
          orgToast("errors.activationFailed"),
          err,
          orgToast("fallback.activateJobGrade")
        ),
    },
  })
  const deactivateMut = useDeactivateJobGrade({
    mutation: {
      onSuccess: (_, vars) => {
        invalidate(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobGradeDeactivated") })
      },
      onError: (err) =>
        notifyError(
          orgToast("errors.deactivationFailed"),
          err,
          orgToast("fallback.deactivateJobGrade")
        ),
    },
  })
  const deleteMut = useDeleteJobGrade({
    mutation: {
      onSuccess: (_, vars) => {
        invalidate(vars.path.refId)
        toast.add({ type: "success", title: orgToast("success.jobGradeDeleted") })
      },
      onError: (err) =>
        notifyError(orgToast("errors.deleteFailed"), err, orgToast("fallback.deleteJobGrade")),
    },
  })

  return {
    createGrade: (body: CreateJobGradeRequest) => createMut.mutateAsync({ body }),
    isCreating: createMut.isPending,
    updateGrade: (refId: string, body: UpdateJobGradeRequest) =>
      updateMut.mutateAsync({ path: { refId }, body }),
    isUpdating: updateMut.isPending,
    activateGrade: (refId: string) => activateMut.mutateAsync({ path: { refId } }),
    deactivateGrade: (refId: string) => deactivateMut.mutateAsync({ path: { refId } }),
    deleteGrade: (refId: string) => deleteMut.mutateAsync({ path: { refId } }),
    isDeleting: deleteMut.isPending,
  }
}
