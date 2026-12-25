import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { getLegalEntityQueryKey } from "@/api/generated/hooks/organizations/useGetLegalEntity"
import { searchLegalEntitiesQueryKey } from "@/api/generated/hooks/organizations/useSearchLegalEntities"
import { useSetLegalEntityHolidayCalendar } from "@/api/generated/hooks/organizations/useSetLegalEntityHolidayCalendar"
import { useSetTaxBranchHolidayCalendar } from "@/api/generated/hooks/organizations/useSetTaxBranchHolidayCalendar"
import { toast } from "@/components/ui/toast"
import { formatOrgError } from "@/lib/organization/org-api-parsers"

export function useOrgHolidayCalendarMutations(legalEntityRefId: string) {
  const queryClient = useQueryClient()

  const invalidate = React.useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: getLegalEntityQueryKey({ path: { refId: legalEntityRefId } }),
    })
    void queryClient.invalidateQueries({
      queryKey: searchLegalEntitiesQueryKey(),
    })
  }, [legalEntityRefId, queryClient])

  const setEntityMutation = useSetLegalEntityHolidayCalendar({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({
          type: "success",
          title: "Legal entity holiday calendar updated",
        })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: "Update failed",
          description: formatOrgError(
            err,
            "Could not update legal entity holiday calendar."
          ),
        }),
    },
  })

  const setBranchMutation = useSetTaxBranchHolidayCalendar({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({
          type: "success",
          title: "Tax branch holiday calendar updated",
        })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: "Update failed",
          description: formatOrgError(
            err,
            "Could not update tax branch holiday calendar."
          ),
        }),
    },
  })

  return {
    setEntityHolidayCalendar: (holidayCalendarRefId: string | null) =>
      setEntityMutation.mutateAsync({
        path: { refId: legalEntityRefId },
        body: { holidayCalendarRefId },
      }),
    setBranchHolidayCalendar: (
      branchRefId: string,
      holidayCalendarRefId: string | null
    ) =>
      setBranchMutation.mutateAsync({
        path: { legalEntityRefId, refId: branchRefId },
        body: { holidayCalendarRefId },
      }),
    isPending: setEntityMutation.isPending || setBranchMutation.isPending,
  }
}
