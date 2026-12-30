import { localizePeopleMessage } from "@/lib/people/people-message"
import i18n from "@/lib/i18n"
import * as React from "react"
import { useQueries, useQueryClient } from "@tanstack/react-query"
import { getEmployeeRosterRange } from "@/api/generated/clients/timeAttendance/getEmployeeRosterRange"
import { useAssignEmployeeSchedule } from "@/api/generated/hooks/timeAttendance/useAssignEmployeeSchedule"
import { useBulkPublishRosterEntries } from "@/api/generated/hooks/timeAttendance/useBulkPublishRosterEntries"
import { useDeleteEmployeeScheduleAssignment } from "@/api/generated/hooks/timeAttendance/useDeleteEmployeeScheduleAssignment"
import { useDeleteShiftRosterEntry } from "@/api/generated/hooks/timeAttendance/useDeleteShiftRosterEntry"
import { useGetEmployeeHolidayCalendarRefId } from "@/api/generated/hooks/timeAttendance/useGetEmployeeHolidayCalendarRefId"
import { useGetEmployeeRosterRange } from "@/api/generated/hooks/timeAttendance/useGetEmployeeRosterRange"
import { useGetEmployeeScheduleAssignments } from "@/api/generated/hooks/timeAttendance/useGetEmployeeScheduleAssignments"
import { usePublishShiftRosterEntry } from "@/api/generated/hooks/timeAttendance/usePublishShiftRosterEntry"
import { useResolveEmployeeSchedule } from "@/api/generated/hooks/timeAttendance/useResolveEmployeeSchedule"
import { useUpdateEmployeeScheduleAssignment } from "@/api/generated/hooks/timeAttendance/useUpdateEmployeeScheduleAssignment"
import { useUpsertShiftRosterEntry } from "@/api/generated/hooks/timeAttendance/useUpsertShiftRosterEntry"
import type { AssignEmployeeScheduleCommand } from "@/api/generated/types/AssignEmployeeScheduleCommand"
import type { BulkPublishRosterEntriesCommand } from "@/api/generated/types/BulkPublishRosterEntriesCommand"
import type { ShiftRosterEntryDto } from "@/api/generated/types/ShiftRosterEntryDto"
import type { UpdateEmployeeScheduleAssignmentRequest } from "@/api/generated/types/UpdateEmployeeScheduleAssignmentRequest"
import type { UpsertShiftRosterEntryCommand } from "@/api/generated/types/UpsertShiftRosterEntryCommand"
import { toast } from "@/components/ui/toast"
import { formatOrgError } from "@/lib/organization/org-api-parsers"

export function useEmployeeScheduleAssignmentsQuery(employeeRefId: string | null) {
  return useGetEmployeeScheduleAssignments(
    { path: { employeeRefId: employeeRefId ?? "" }, query: {} },
    { query: { enabled: Boolean(employeeRefId), staleTime: 30 * 1000 } }
  )
}

export function useEmployeeResolvedScheduleQuery(params: {
  employeeId: string | null
  fromDate: string
  toDate: string
}) {
  return useResolveEmployeeSchedule(
    {
      query: {
        EmployeeRefId: params.employeeId ?? "",
        FromDate: params.fromDate,
        ToDate: params.toDate,
      },
    },
    { query: { enabled: Boolean(params.employeeId), staleTime: 30 * 1000 } }
  )
}

export function useEmployeeHolidayCalendarIdQuery(employeeRefId: string | null) {
  return useGetEmployeeHolidayCalendarRefId(
    { query: { EmployeeRefId: employeeRefId ?? "" } },
    { query: { enabled: Boolean(employeeRefId), staleTime: 60 * 1000 } }
  )
}

export function useEmployeeRosterRangeQuery(params: {
  employeeId: string | null
  fromDate: string
  toDate: string
}) {
  return useGetEmployeeRosterRange(
    {
      path: { employeeRefId: params.employeeId ?? "" },
      query: { fromDate: params.fromDate, toDate: params.toDate },
    },
    { query: { enabled: Boolean(params.employeeId), staleTime: 30 * 1000 } }
  )
}

export function useTeamWeeklyRosterQueries(params: {
  employeeIds: string[]
  fromDate: string
  toDate: string
}) {
  const results = useQueries({
    queries: params.employeeIds.map((employeeRefId) => ({
      queryKey: [
        {
          url: "/api/v1/time-attendance/roster/employee/:employeeRefId",
          params: { employeeRefId },
        },
        { fromDate: params.fromDate, toDate: params.toDate },
      ],
      queryFn: () =>
        getEmployeeRosterRange({
          path: { employeeRefId },
          query: { fromDate: params.fromDate, toDate: params.toDate },
          throwOnError: true,
        }).unwrap(),
      staleTime: 30 * 1000,
    })),
  })
  return React.useMemo(() => {
    const map = new Map<string, ShiftRosterEntryDto[]>()
    params.employeeIds.forEach((id, idx) => map.set(id, results[idx]?.data ?? []))
    const firstError = results.find((r) => r.isError)?.error ?? null
    const refetchAll = () => {
      for (const r of results) {
        void r.refetch()
      }
    }
    return {
      rosterByEmployee: map,
      isLoading: results.some((r) => r.isLoading),
      firstError,
      refetchAll,
    }
  }, [params.employeeIds, results])
}

function useInvalidateAttendance() {
  const qc = useQueryClient()
  return React.useCallback(() => {
    void qc.invalidateQueries({
      predicate: (q) =>
        Array.isArray(q.queryKey) &&
        typeof q.queryKey[0] === "object" &&
        q.queryKey[0] !== null &&
        "url" in q.queryKey[0] &&
        String((q.queryKey[0] as { url?: string }).url).includes("/time-attendance/"),
    })
  }, [qc])
}

function notifyErr(title: string, err: unknown, fallback: string) {
  toast.add({
    type: "error",
    title: localizePeopleMessage(title),
    description: formatOrgError(err, localizePeopleMessage(fallback)),
  })
}

export function useRosterMutations() {
  const inv = useInvalidateAttendance()
  const ok = (title: string, description?: string) => () => {
    inv()
    toast.add({ type: "success", title: localizePeopleMessage(title), description })
  }

  const assign = useAssignEmployeeSchedule({
    mutation: {
      onSuccess: ok("Work schedule assigned"),
      onError: (e) => notifyErr("Assign failed", e, "Failed."),
    },
  })
  const updateAssign = useUpdateEmployeeScheduleAssignment({
    mutation: {
      onSuccess: ok("Schedule assignment updated"),
      onError: (e) => notifyErr(i18n.t("people.toast.k4de04cd91a"), e, "Failed."),
    },
  })
  const deleteAssign = useDeleteEmployeeScheduleAssignment({
    mutation: {
      onSuccess: ok("Schedule assignment removed"),
      onError: (e) => notifyErr("Remove failed", e, "Failed."),
    },
  })
  const upsert = useUpsertShiftRosterEntry({
    mutation: {
      onSuccess: ok("Roster entry saved"),
      onError: (e) => notifyErr("Save failed", e, "Failed."),
    },
  })
  const publish = usePublishShiftRosterEntry({
    mutation: {
      onSuccess: ok("Roster entry published"),
      onError: (e) => notifyErr("Publish failed", e, "Failed."),
    },
  })
  const bulk = useBulkPublishRosterEntries({
    mutation: {
      onSuccess: (count) => {
        inv()
        toast.add({
          type: "success",
          title: i18n.t("people.toast.kb86af45e7a"),
          description: i18n.t("peopleUi.roster.toast.bulkPublishedDescription", { count }),
        })
      },
      onError: (e) => notifyErr("Bulk publish failed", e, "Failed."),
    },
  })
  const remove = useDeleteShiftRosterEntry({
    mutation: {
      onSuccess: ok("Roster entry removed"),
      onError: (e) => notifyErr("Remove failed", e, "Failed."),
    },
  })

  return {
    assignSchedule: (body: AssignEmployeeScheduleCommand) => assign.mutateAsync({ body }),
    updateAssignment: (refId: string, body: UpdateEmployeeScheduleAssignmentRequest) =>
      updateAssign.mutateAsync({ path: { refId }, body }),
    deleteAssignment: (refId: string) => deleteAssign.mutateAsync({ path: { refId } }),
    upsertRoster: (body: UpsertShiftRosterEntryCommand) => upsert.mutateAsync({ body }),
    publishRoster: (refId: string) => publish.mutateAsync({ path: { refId } }),
    bulkPublish: (body: BulkPublishRosterEntriesCommand) => bulk.mutateAsync({ body }),
    deleteRoster: (refId: string) => remove.mutateAsync({ path: { refId } }),
    isAssigning: assign.isPending || updateAssign.isPending,
    isSavingRoster: upsert.isPending || publish.isPending || remove.isPending,
    isBulkPublishing: bulk.isPending,
  }
}
