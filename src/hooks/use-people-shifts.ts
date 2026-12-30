import i18n from "@/lib/i18n"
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
        toast.add({ type: "success", title: i18n.t("people.toast.keab552b1fd") })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: i18n.t("people.toast.k619005b8e1"),
          description: formatOrgError(
            err,
            i18n.t("peopleUi.shiftsSchedules.shifts.toast.createErrorFallback")
          ),
        }),
    },
  })

  const updateMutation = useUpdateShiftDefinition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.kf47377af5b") })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: i18n.t("people.toast.k77c29cb837"),
          description: formatOrgError(
            err,
            i18n.t("peopleUi.shiftsSchedules.shifts.toast.updateErrorFallback")
          ),
        }),
    },
  })

  const deleteMutation = useDeleteShiftDefinition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.kaeb89f1c20") })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: i18n.t("people.toast.kde7306eb8b"),
          description: formatOrgError(
            err,
            i18n.t("peopleUi.shiftsSchedules.shifts.toast.deleteErrorFallback")
          ),
        }),
    },
  })

  const activateMutation = useActivateShiftDefinition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.k2b3ff6f767") })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: i18n.t("people.toast.k22fce9109c"),
          description: formatOrgError(
            err,
            i18n.t("peopleUi.shiftsSchedules.shifts.toast.activateErrorFallback")
          ),
        }),
    },
  })

  const deactivateMutation = useDeactivateShiftDefinition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.k401b8ef4b7") })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: i18n.t("people.toast.k41d3fb04d5"),
          description: formatOrgError(
            err,
            i18n.t("peopleUi.shiftsSchedules.shifts.toast.deactivateErrorFallback")
          ),
        }),
    },
  })

  return {
    createShift: (body: CreateShiftDefinitionCommand) => createMutation.mutateAsync({ body }),
    updateShift: (refId: string, body: UpdateShiftDefinitionRequest) =>
      updateMutation.mutateAsync({ path: { refId }, body }),
    deleteShift: (refId: string) => deleteMutation.mutateAsync({ path: { refId } }),
    activateShift: (refId: string) => activateMutation.mutateAsync({ path: { refId } }),
    deactivateShift: (refId: string) => deactivateMutation.mutateAsync({ path: { refId } }),
    isSaving: createMutation.isPending || updateMutation.isPending,
    isDeleting: deleteMutation.isPending,
  }
}
