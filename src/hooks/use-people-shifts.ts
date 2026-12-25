import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useActivateShiftDefinition } from "@/api/generated/hooks/timeAttendance/useActivateShiftDefinition"
import { useCreateShiftDefinition } from "@/api/generated/hooks/timeAttendance/useCreateShiftDefinition"
import { useDeactivateShiftDefinition } from "@/api/generated/hooks/timeAttendance/useDeactivateShiftDefinition"
import { useDeleteShiftDefinition } from "@/api/generated/hooks/timeAttendance/useDeleteShiftDefinition"
import {
  searchShiftDefinitionsQueryKey,
  useSearchShiftDefinitions,
} from "@/api/generated/hooks/timeAttendance/useSearchShiftDefinitions"
import { useUpdateShiftDefinition } from "@/api/generated/hooks/timeAttendance/useUpdateShiftDefinition"
import type { CreateShiftDefinitionCommand } from "@/api/generated/types/CreateShiftDefinitionCommand"
import type { UpdateShiftDefinitionRequest } from "@/api/generated/types/UpdateShiftDefinitionRequest"
import { toast } from "@/components/ui/toast"
import { formatOrgError, parseOrgPaged } from "@/lib/organization/org-api-parsers"

export function useShiftDefinitionsQuery(params: {
  pageNumber?: number
  pageSize?: number
  keyword?: string
  isActive?: boolean
}) {
  const pageNumber = params.pageNumber ?? 1
  const pageSize = params.pageSize ?? 50
  const query = useSearchShiftDefinitions(
    {
      query: {
        PageNumber: pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        IsActive: params.isActive,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, pageNumber, pageSize),
    [pageNumber, pageSize, query.data]
  )
  return { ...query, paged }
}

export function useShiftDefinitionMutations() {
  const queryClient = useQueryClient()
  const invalidate = React.useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: searchShiftDefinitionsQueryKey(),
    })
  }, [queryClient])

  const createMutation = useCreateShiftDefinition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Shift definition created" })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: "Create shift failed",
          description: formatOrgError(err, "Could not create shift definition."),
        }),
    },
  })

  const updateMutation = useUpdateShiftDefinition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Shift definition updated" })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: "Update shift failed",
          description: formatOrgError(err, "Could not update shift definition."),
        }),
    },
  })

  const deleteMutation = useDeleteShiftDefinition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Shift definition deleted" })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: "Delete shift failed",
          description: formatOrgError(err, "Could not delete shift definition."),
        }),
    },
  })

  const activateMutation = useActivateShiftDefinition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Shift activated" })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: "Activate failed",
          description: formatOrgError(err, "Could not activate shift."),
        }),
    },
  })

  const deactivateMutation = useDeactivateShiftDefinition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: "Shift deactivated" })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: "Deactivate failed",
          description: formatOrgError(err, "Could not deactivate shift."),
        }),
    },
  })

  return {
    createShift: (body: CreateShiftDefinitionCommand) =>
      createMutation.mutateAsync({ body }),
    updateShift: (refId: string, body: UpdateShiftDefinitionRequest) =>
      updateMutation.mutateAsync({ path: { refId }, body }),
    deleteShift: (refId: string) =>
      deleteMutation.mutateAsync({ path: { refId } }),
    activateShift: (refId: string) =>
      activateMutation.mutateAsync({ path: { refId } }),
    deactivateShift: (refId: string) =>
      deactivateMutation.mutateAsync({ path: { refId } }),
    isSaving: createMutation.isPending || updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}
