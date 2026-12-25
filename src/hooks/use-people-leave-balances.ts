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

export function useEmployeeLeaveBalancesQuery(
  employeeRefId: string | null,
  policyYear: number
) {
  return useGetLeaveBalancesByEmployeeAndYear(
    { query: { employeeRefId: employeeRefId ?? "", policyYear } },
    { query: { enabled: Boolean(employeeRefId), staleTime: 30 * 1000 } }
  )
}

export function useLeaveLedgerQuery(
  leaveBalanceRefId: string | null,
  pageNumber: number
) {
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
        String((q.queryKey[0] as { url?: string }).url).includes(
          "/leave/balances"
        ),
    })
  }, [queryClient])

  const accrueMutation = useAccrueLeaveBalance({
    mutation: {
      onSuccess: () => {
        invalidateBalances()
        toast.add({ type: "success", title: "Leave balance accrued" })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: "Accrual failed",
          description: formatOrgError(err, "Could not accrue leave balance."),
        }),
    },
  })

  const adjustMutation = useAdjustLeaveBalance({
    mutation: {
      onSuccess: () => {
        invalidateBalances()
        toast.add({ type: "success", title: "Leave balance adjusted" })
      },
      onError: (err) =>
        toast.add({
          type: "error",
          title: "Adjustment failed",
          description: formatOrgError(err, "Could not adjust leave balance."),
        }),
    },
  })

  return {
    accrueBalance: (body: AccrueLeaveBalanceCommand) =>
      accrueMutation.mutateAsync({ body }),
    adjustBalance: (body: AdjustLeaveBalanceCommand) =>
      adjustMutation.mutateAsync({ body }),
    isAccruing: accrueMutation.isPending,
    isAdjusting: adjustMutation.isPending,
  }
}
