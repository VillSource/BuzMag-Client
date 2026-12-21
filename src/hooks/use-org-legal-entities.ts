import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivateTaxBranch } from "@/api/generated/hooks/organizations/useActivateTaxBranch"
import { useAddTaxBranch } from "@/api/generated/hooks/organizations/useAddTaxBranch"
import { useCloseTaxBranch } from "@/api/generated/hooks/organizations/useCloseTaxBranch"
import { useCreateLegalEntity } from "@/api/generated/hooks/organizations/useCreateLegalEntity"
import { useDeleteLegalEntity } from "@/api/generated/hooks/organizations/useDeleteLegalEntity"
import {
  getLegalEntityQueryKey,
  useGetLegalEntity,
} from "@/api/generated/hooks/organizations/useGetLegalEntity"
import { lookupLegalEntitiesQueryKey } from "@/api/generated/hooks/organizations/useLookupLegalEntities"
import { useRemoveTaxBranch } from "@/api/generated/hooks/organizations/useRemoveTaxBranch"
import {
  searchLegalEntitiesQueryKey,
  useSearchLegalEntities,
} from "@/api/generated/hooks/organizations/useSearchLegalEntities"
import { useUpdateLegalEntity } from "@/api/generated/hooks/organizations/useUpdateLegalEntity"
import { useUpdateLegalEntityProfile } from "@/api/generated/hooks/organizations/useUpdateLegalEntityProfile"
import { useUpdateTaxBranch } from "@/api/generated/hooks/organizations/useUpdateTaxBranch"
import type { AddTaxBranchRequest } from "@/api/generated/types/AddTaxBranchRequest"
import type { CreateLegalEntityRequest } from "@/api/generated/types/CreateLegalEntityRequest"
import type { UpdateLegalEntityProfileRequest } from "@/api/generated/types/UpdateLegalEntityProfileRequest"
import type { UpdateLegalEntityRequest } from "@/api/generated/types/UpdateLegalEntityRequest"
import type { UpdateTaxBranchRequest } from "@/api/generated/types/UpdateTaxBranchRequest"
import { toast } from "@/components/ui/toast"
import {
  formatOrgError,
  parseOrgPaged,
} from "@/lib/organization/org-api-parsers"

export interface LegalEntityFilters {
  pageNumber: number
  pageSize: number
  keyword: string
  countryCode: string
}

function notifyError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatOrgError(error, fallback),
  })
}

export function useOrgLegalEntitiesQuery(filters: LegalEntityFilters) {
  const query = useSearchLegalEntities({
    query: {
      PageNumber: filters.pageNumber,
      PageSize: filters.pageSize,
      Keyword: filters.keyword.trim() || undefined,
      CountryCode: filters.countryCode.trim().toUpperCase() || undefined,
    },
  })
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, filters.pageNumber, filters.pageSize),
    [filters.pageNumber, filters.pageSize, query.data]
  )
  return { ...query, paged }
}

export function useOrgLegalEntityDetailQuery(refId: string | null) {
  return useGetLegalEntity(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId) } }
  )
}

export function useOrgLegalEntityMutations() {
  const queryClient = useQueryClient()

  const invalidateAll = React.useCallback(
    (refId?: string) => {
      void queryClient.invalidateQueries({
        queryKey: searchLegalEntitiesQueryKey(),
      })
      void queryClient.invalidateQueries({
        queryKey: lookupLegalEntitiesQueryKey(),
      })
      if (refId) {
        void queryClient.invalidateQueries({
          queryKey: getLegalEntityQueryKey({ path: { refId } }),
        })
      }
    },
    [queryClient]
  )

  const createMutation = useCreateLegalEntity({
    mutation: {
      onSuccess: () => {
        invalidateAll()
        toast.add({ type: "success", title: "Legal entity created" })
      },
      onError: (err) =>
        notifyError("Create failed", err, "Could not create legal entity."),
    },
  })

  const updateMutation = useUpdateLegalEntity({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Legal entity updated" })
      },
      onError: (err) =>
        notifyError("Update failed", err, "Could not update legal entity."),
    },
  })

  const profileMutation = useUpdateLegalEntityProfile({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Company profile updated" })
      },
      onError: (err) =>
        notifyError(
          "Profile update failed",
          err,
          "Could not update company profile."
        ),
    },
  })

  const deleteMutation = useDeleteLegalEntity({
    mutation: {
      onSuccess: (_, vars) => {
        invalidateAll(vars.path.refId)
        toast.add({ type: "success", title: "Legal entity deleted" })
      },
      onError: (err) =>
        notifyError("Delete failed", err, "Could not delete legal entity."),
    },
  })

  return {
    createLegalEntity: (body: CreateLegalEntityRequest) =>
      createMutation.mutateAsync({ body }),
    isCreating: createMutation.isPending,
    updateLegalEntity: (refId: string, body: UpdateLegalEntityRequest) =>
      updateMutation.mutateAsync({ path: { refId }, body }),
    isUpdating: updateMutation.isPending,
    updateProfile: (refId: string, body: UpdateLegalEntityProfileRequest) =>
      profileMutation.mutateAsync({ path: { refId }, body }),
    isUpdatingProfile: profileMutation.isPending,
    deleteLegalEntity: (refId: string) =>
      deleteMutation.mutateAsync({ path: { refId } }),
    isDeleting: deleteMutation.isPending,
  }
}

export function useOrgTaxBranchMutations(legalEntityRefId: string) {
  const queryClient = useQueryClient()

  const invalidate = React.useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: getLegalEntityQueryKey({ path: { refId: legalEntityRefId } }),
    })
    void queryClient.invalidateQueries({
      queryKey: searchLegalEntitiesQueryKey(),
    })
  }, [legalEntityRefId, queryClient])

  const addMutation = useAddTaxBranch({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Tax branch added" })
      },
      onError: (err) =>
        notifyError("Add branch failed", err, "Could not add tax branch."),
    },
  })

  const updateMutation = useUpdateTaxBranch({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Tax branch updated" })
      },
      onError: (err) =>
        notifyError("Update branch failed", err, "Could not update tax branch."),
    },
  })

  const activateMutation = useActivateTaxBranch({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Tax branch activated" })
      },
      onError: (err) =>
        notifyError("Activation failed", err, "Could not activate tax branch."),
    },
  })

  const closeMutation = useCloseTaxBranch({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Tax branch closed" })
      },
      onError: (err) =>
        notifyError("Close failed", err, "Could not close tax branch."),
    },
  })

  const removeMutation = useRemoveTaxBranch({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Tax branch removed" })
      },
      onError: (err) =>
        notifyError("Remove failed", err, "Could not remove tax branch."),
    },
  })

  return {
    addBranch: (body: AddTaxBranchRequest) =>
      addMutation.mutateAsync({ path: { legalEntityRefId }, body }),
    isAdding: addMutation.isPending,
    updateBranch: (refId: string, body: UpdateTaxBranchRequest) =>
      updateMutation.mutateAsync({ path: { legalEntityRefId, refId }, body }),
    isUpdating: updateMutation.isPending,
    activateBranch: (refId: string) =>
      activateMutation.mutateAsync({ path: { legalEntityRefId, refId } }),
    closeBranch: (refId: string) =>
      closeMutation.mutateAsync({ path: { legalEntityRefId, refId } }),
    removeBranch: (refId: string) =>
      removeMutation.mutateAsync({ path: { legalEntityRefId, refId } }),
    isRemoving: removeMutation.isPending,
  }
}
