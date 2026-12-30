import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useAccrueLeaveBalance } from "@/api/generated/hooks/leave/useAccrueLeaveBalance"
import { useAdjustLeaveBalance } from "@/api/generated/hooks/leave/useAdjustLeaveBalance"
import { useGetLeaveBalancesByEmployeeAndYear } from "@/api/generated/hooks/leave/useGetLeaveBalancesByEmployeeAndYear"
import { useGetLeaveLedgerEntries } from "@/api/generated/hooks/leave/useGetLeaveLedgerEntries"
import type { AccrueLeaveBalanceCommand } from "@/api/generated/types/AccrueLeaveBalanceCommand"
import type { AdjustLeaveBalanceCommand } from "@/api/generated/types/AdjustLeaveBalanceCommand"
import { toast } from "@/components/ui/toast"
import { formatOrgError, parseOrgPaged } from "@/lib/organization/org-api-parsers"

export function useEmployeeLeaveBalancesQuery(employeeRefId: string | null, policyYear: number) {
  return useGetLeaveBalancesByEmployeeAndYear(
    { query: { employeeRefId: employeeRefId ?? "", policyYear } },
    { query: { enabled: Boolean(employeeRefId), staleTime: 30 * 1000 } }
  )
}

export function useLeaveLedgerQuery(leaveBalanceRefId: string | null, pageNumber: number) {
  const query = useGetLeaveLedgerEntries(
    {
      path: { refId: leaveBalanceRefId ?? "" },
      query: { pageNumber, pageSize: 20 },
    },
    { query: { enabled: Boolean(leaveBalanceRefId), staleTime: 15 * 1000 } }
  )
  const paged = React.useMemo(
    () => parseOrgPaged(query.data, pageNumber, 20),
    [pageNumber, query.data]
  )
  return { ...query, paged }
}

export function useLeaveBalanceMutations() {
  const queryClient = useQueryClient()
  const invalidateBalances = React.useCallback(() => {
    void queryClient.invalidateQueries({
      predicate: (q) =>
        Array.isArray(q.queryKey) &&
        typeof q.queryKey[0] === "object" &&
        q.queryKey[0] !== null &&
        "url" in q.queryKey[0] &&
        String((q.queryKey[0] as { url?: string }).url).includes("/leave/balances"),
    })
  }, [queryClient])

  const accrueMutation = useAccrueLeaveBalance({
    mutation: {
      onSuccess: () => {
        invalidateBalances()
        toast.add({ type: "success", title: i18n.t("people.toast.k77dae94a5d") })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: i18n.t("people.toast.kf4b9ca962a"),
          description: formatOrgError(
            err,
            i18n.t("peopleUi.leaveBalances.toast.accrueErrorFallback")
          ),
        }),
    },
  })

  const adjustMutation = useAdjustLeaveBalance({
    mutation: {
      onSuccess: () => {
        invalidateBalances()
        toast.add({ type: "success", title: i18n.t("people.toast.k264496df81") })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: i18n.t("people.toast.k649a497d36"),
          description: formatOrgError(
            err,
            i18n.t("peopleUi.leaveBalances.toast.adjustErrorFallback")
          ),
        }),
    },
  })

  return {
    accrueBalance: (body: AccrueLeaveBalanceCommand) => accrueMutation.mutateAsync({ body }),
    adjustBalance: (body: AdjustLeaveBalanceCommand) => adjustMutation.mutateAsync({ body }),
    isAccruing: accrueMutation.isPending,
    isAdjusting: adjustMutation.isPending,
  }
}
