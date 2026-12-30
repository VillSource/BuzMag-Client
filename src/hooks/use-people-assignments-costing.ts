import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useAssignWorkerPosition } from "@/api/generated/hooks/people/useAssignWorkerPosition"
import { useEndPositionAssignment } from "@/api/generated/hooks/people/useEndPositionAssignment"
import { useEndWorkerCostAllocationSchedule } from "@/api/generated/hooks/people/useEndWorkerCostAllocationSchedule"
import {
  getWorkerCostAllocationHistoryQueryKey,
  useGetWorkerCostAllocationHistory,
} from "@/api/generated/hooks/people/useGetWorkerCostAllocationHistory"
import {
  getWorkerPositionAssignmentsQueryKey,
  useGetWorkerPositionAssignments,
} from "@/api/generated/hooks/people/useGetWorkerPositionAssignments"
import { getWorkRelationshipByRefIdQueryKey } from "@/api/generated/hooks/people/useGetWorkRelationshipByRefId"
import {
  resolveEffectiveWorkerCostingQueryKey,
  useResolveEffectiveWorkerCosting,
} from "@/api/generated/hooks/people/useResolveEffectiveWorkerCosting"
import { useScheduleWorkerCostAllocation } from "@/api/generated/hooks/people/useScheduleWorkerCostAllocation"
import { searchWorkforceTransactionsQueryKey } from "@/api/generated/hooks/people/useSearchWorkforceTransactions"
import { searchWorkRelationshipsQueryKey } from "@/api/generated/hooks/people/useSearchWorkRelationships"
import { useTransferWorkerPrimaryPosition } from "@/api/generated/hooks/people/useTransferWorkerPrimaryPosition"
import { useUpdatePositionAssignment } from "@/api/generated/hooks/people/useUpdatePositionAssignment"
import type { AssignWorkerPositionCommand } from "@/api/generated/types/AssignWorkerPositionCommand"
import type { EndAssignmentBody } from "@/api/generated/types/EndAssignmentBody"
import type { EndCostScheduleBody } from "@/api/generated/types/EndCostScheduleBody"
import type { ScheduleWorkerCostAllocationCommand } from "@/api/generated/types/ScheduleWorkerCostAllocationCommand"
import type { TransferWorkerPrimaryPositionCommand } from "@/api/generated/types/TransferWorkerPrimaryPositionCommand"
import type { UpdateAssignmentBody } from "@/api/generated/types/UpdateAssignmentBody"
import { toast } from "@/components/ui/toast"
import { formatPeopleError } from "@/lib/people/people-api-parsers"

function notifyError(title: string, error: unknown, fallback: string) {
  toast.add({
    type: "error",
    title,
    description: formatPeopleError(error, fallback),
  })
}

export function usePeopleWorkerPositionsQuery(
  workRelationshipRefId: string | null,
  activeOnly = false
) {
  return useGetWorkerPositionAssignments(
    {
      path: { workRelationshipRefId: workRelationshipRefId ?? "" },
      query: { activeOnly },
    },
    { query: { enabled: Boolean(workRelationshipRefId) } }
  )
}

export function usePeoplePositionAssignmentMutations(workRelationshipRefId: string) {
  const queryClient = useQueryClient()

  const invalidate = React.useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: getWorkerPositionAssignmentsQueryKey({
        path: { workRelationshipRefId },
      }),
    })
    void queryClient.invalidateQueries({
      queryKey: resolveEffectiveWorkerCostingQueryKey({
        path: { workRelationshipRefId },
      }),
    })
    void queryClient.invalidateQueries({
      queryKey: getWorkRelationshipByRefIdQueryKey({
        path: { workRelationshipRefId },
      }),
    })
    void queryClient.invalidateQueries({
      queryKey: searchWorkRelationshipsQueryKey(),
    })
    void queryClient.invalidateQueries({
      queryKey: searchWorkforceTransactionsQueryKey(),
    })
    void queryClient.invalidateQueries({
      predicate: (q) => {
        const first = q.queryKey[0]
        return (
          typeof first === "object" &&
          first !== null &&
          "url" in first &&
          typeof first.url === "string" &&
          first.url.includes("/position-assignments/by-position/")
        )
      },
    })
  }, [queryClient, workRelationshipRefId])

  const assignMut = useAssignWorkerPosition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.k3fefd178af") })
      },
      onError: (err) =>
        notifyError(
          i18n.t("peopleUi.workers.positions.toast.assignErrorTitle"),
          err,
          i18n.t("peopleUi.workers.positions.toast.assignErrorFallback")
        ),
    },
  })
  const transferMut = useTransferWorkerPrimaryPosition({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.kccaa36bbf0") })
      },
      onError: (err) =>
        notifyError(
          i18n.t("peopleUi.workers.positions.toast.transferErrorTitle"),
          err,
          i18n.t("peopleUi.workers.positions.toast.transferErrorFallback")
        ),
    },
  })
  const updateMut = useUpdatePositionAssignment({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.k070358bec2") })
      },
      onError: (err) =>
        notifyError(
          i18n.t("peopleUi.workers.positions.toast.updateErrorTitle"),
          err,
          i18n.t("peopleUi.workers.positions.toast.updateErrorFallback")
        ),
    },
  })
  const endMut = useEndPositionAssignment({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.ke39007cf14") })
      },
      onError: (err) =>
        notifyError(
          i18n.t("peopleUi.workers.positions.toast.endErrorTitle"),
          err,
          i18n.t("peopleUi.workers.positions.toast.endErrorFallback")
        ),
    },
  })

  return {
    assignPosition: (body: AssignWorkerPositionCommand) => assignMut.mutateAsync({ body }),
    isAssigning: assignMut.isPending,
    transferPrimary: (body: TransferWorkerPrimaryPositionCommand) =>
      transferMut.mutateAsync({ body }),
    isTransferring: transferMut.isPending,
    updateAssignment: (assignmentRefId: string, body: UpdateAssignmentBody) =>
      updateMut.mutateAsync({ path: { assignmentRefId }, body }),
    isUpdatingAssignment: updateMut.isPending,
    endAssignment: (assignmentRefId: string, body: EndAssignmentBody) =>
      endMut.mutateAsync({ path: { assignmentRefId }, body }),
    isEndingAssignment: endMut.isPending,
  }
}

export function usePeopleWorkerCostingQueries(
  workRelationshipRefId: string | null,
  enabled = true
) {
  const active = enabled && Boolean(workRelationshipRefId)
  const effectiveQuery = useResolveEffectiveWorkerCosting(
    { path: { workRelationshipRefId: workRelationshipRefId ?? "" } },
    { query: { enabled: active, retry: false } }
  )
  const historyQuery = useGetWorkerCostAllocationHistory(
    { path: { workRelationshipRefId: workRelationshipRefId ?? "" } },
    { query: { enabled: active } }
  )
  return {
    effective: effectiveQuery.data,
    isLoadingEffective: effectiveQuery.isLoading,
    isEffectiveError: effectiveQuery.isError,
    schedules: historyQuery.data ?? [],
    isLoadingSchedules: historyQuery.isLoading,
    isSchedulesError: historyQuery.isError,
    refetchAll: () => {
      void effectiveQuery.refetch()
      void historyQuery.refetch()
    },
  }
}

export function usePeopleCostAllocationMutations(workRelationshipRefId: string) {
  const queryClient = useQueryClient()

  const invalidate = React.useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: getWorkerCostAllocationHistoryQueryKey({
        path: { workRelationshipRefId },
      }),
    })
    void queryClient.invalidateQueries({
      queryKey: resolveEffectiveWorkerCostingQueryKey({
        path: { workRelationshipRefId },
      }),
    })
    void queryClient.invalidateQueries({
      queryKey: searchWorkforceTransactionsQueryKey(),
    })
  }, [queryClient, workRelationshipRefId])

  const scheduleMut = useScheduleWorkerCostAllocation({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.kbb2f7cac77") })
      },
      onError: (err) =>
        notifyError(
          i18n.t("peopleUi.workers.costing.toast.scheduleErrorTitle"),
          err,
          i18n.t("peopleUi.workers.costing.toast.scheduleErrorFallback")
        ),
    },
  })
  const endMut = useEndWorkerCostAllocationSchedule({
    mutation: {
      onSuccess: () => {
        invalidate()
        toast.add({ type: "success", title: i18n.t("people.toast.k376e98aeeb") })
      },
      onError: (err) =>
        notifyError(
          i18n.t("peopleUi.workers.costing.toast.closeErrorTitle"),
          err,
          i18n.t("peopleUi.workers.costing.toast.closeErrorFallback")
        ),
    },
  })

  return {
    scheduleCostAllocation: (body: ScheduleWorkerCostAllocationCommand) =>
      scheduleMut.mutateAsync({ body }),
    isScheduling: scheduleMut.isPending,
    endCostSchedule: (scheduleRefId: string, body: EndCostScheduleBody) =>
      endMut.mutateAsync({ path: { scheduleRefId }, body }),
    isEndingSchedule: endMut.isPending,
  }
}
