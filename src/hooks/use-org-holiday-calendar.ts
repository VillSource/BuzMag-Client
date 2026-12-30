import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { getLegalEntityQueryKey } from "@/api/generated/hooks/organizations/useGetLegalEntity"
import { searchLegalEntitiesQueryKey } from "@/api/generated/hooks/organizations/useSearchLegalEntities"
import { useSetLegalEntityHolidayCalendar } from "@/api/generated/hooks/organizations/useSetLegalEntityHolidayCalendar"
import { useSetTaxBranchHolidayCalendar } from "@/api/generated/hooks/organizations/useSetTaxBranchHolidayCalendar"
import { toast } from "@/components/ui/toast"
import { orgToast } from "@/hooks/org-toast"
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
          title: orgToast("success.legalEntityHolidayCalendarUpdated"),
        })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: orgToast("errors.updateFailed"),
          description: formatOrgError(err, orgToast("fallback.updateLegalEntityHolidayCalendar")),
        }),
    },
  })

  const setBranchMutation = useSetTaxBranchHolidayCalendar({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({
          type: "success",
          title: orgToast("success.taxBranchHolidayCalendarUpdated"),
        })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: orgToast("errors.updateFailed"),
          description: formatOrgError(err, orgToast("fallback.updateTaxBranchHolidayCalendar")),
        }),
    },
  })

  return {
    setEntityHolidayCalendar: (holidayCalendarRefId: string | null) =>
      setEntityMutation.mutateAsync({
        path: { refId: legalEntityRefId },
        body: { holidayCalendarRefId },
      }),
    setBranchHolidayCalendar: (branchRefId: string, holidayCalendarRefId: string | null) =>
      setBranchMutation.mutateAsync({
        path: { legalEntityRefId, refId: branchRefId },
        body: { holidayCalendarRefId },
      }),
    isPending: setEntityMutation.isPending || setBranchMutation.isPending,
  }
}
