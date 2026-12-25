import { useQueryClient } from "@tanstack/react-query"
import { useActivateHolidayCalendar } from "@/api/generated/hooks/masterData/useActivateHolidayCalendar"
import { useCloneHolidayCalendarYear } from "@/api/generated/hooks/masterData/useCloneHolidayCalendarYear"
import { useCreateHolidayCalendar } from "@/api/generated/hooks/masterData/useCreateHolidayCalendar"
import { useDeactivateHolidayCalendar } from "@/api/generated/hooks/masterData/useDeactivateHolidayCalendar"
import { useDeleteHolidayCalendar } from "@/api/generated/hooks/masterData/useDeleteHolidayCalendar"
import {
  getHolidayCalendarByRefIdQueryKey,
  useGetHolidayCalendarByRefId,
} from "@/api/generated/hooks/masterData/useGetHolidayCalendarByRefId"
import {
  getHolidayEntriesByYearQueryKey,
  useGetHolidayEntriesByYear,
} from "@/api/generated/hooks/masterData/useGetHolidayEntriesByYear"
import { useRemoveHolidayEntry } from "@/api/generated/hooks/masterData/useRemoveHolidayEntry"
import {
  searchHolidayCalendarsQueryKey,
  useSearchHolidayCalendars,
} from "@/api/generated/hooks/masterData/useSearchHolidayCalendars"
import { useUpdateHolidayCalendar } from "@/api/generated/hooks/masterData/useUpdateHolidayCalendar"
import { useUpsertHolidayEntry } from "@/api/generated/hooks/masterData/useUpsertHolidayEntry"
import {
  notifyMasterDataError,
  notifyMasterDataSuccess,
  parseMasterDataPage,
} from "@/lib/master-data/master-data-parsers"

export function useHolidayCalendarsList(params: {
  pageNumber: number
  pageSize?: number
  keyword?: string
  countryCode?: string | null
  isActive?: boolean
  isSystemTemplate?: boolean
}) {
  const pageSize = params.pageSize ?? 20
  const query = useSearchHolidayCalendars(
    {
      query: {
        PageNumber: params.pageNumber,
        PageSize: pageSize,
        Keyword: params.keyword?.trim() || undefined,
        CountryCode: params.countryCode || undefined,
        IsActive: params.isActive,
        IsSystemTemplate: params.isSystemTemplate,
      },
    },
    { query: { staleTime: 60 * 1000 } }
  )
  const parsed = parseMasterDataPage(query.data, params.pageNumber, pageSize)
  return { ...query, items: parsed.items, meta: parsed.meta }
}

export function useHolidayCalendarDetail(refId: string | null) {
  return useGetHolidayCalendarByRefId(
    { path: { refId: refId ?? "" } },
    { query: { enabled: Boolean(refId), staleTime: 60 * 1000 } }
  )
}

export function useHolidayEntriesByYear(calendarRefId: string | null, year: number) {
  return useGetHolidayEntriesByYear(
    { path: { refId: calendarRefId ?? "", year } },
    { query: { enabled: Boolean(calendarRefId), staleTime: 30 * 1000 } }
  )
}

function useInvalidateHolidayCalendars() {
  const queryClient = useQueryClient()
  const invalidateLists = () => {
    void queryClient.invalidateQueries({ queryKey: searchHolidayCalendarsQueryKey() })
  }
  const invalidateCalendar = (refId: string) => {
    invalidateLists()
    void queryClient.invalidateQueries({
      queryKey: getHolidayCalendarByRefIdQueryKey({ path: { refId } }),
    })
    void queryClient.invalidateQueries({
      predicate: (q) =>
        Array.isArray(q.queryKey) &&
        typeof q.queryKey[0] === "object" &&
        q.queryKey[0] !== null &&
        "url" in q.queryKey[0] &&
        String((q.queryKey[0] as { url?: string }).url).includes("/holiday-calendars/"),
    })
  }
  return { queryClient, invalidateLists, invalidateCalendar }
}

export function useHolidayCalendarMutations() {
  const { queryClient, invalidateLists, invalidateCalendar } =
    useInvalidateHolidayCalendars()

  const create = useCreateHolidayCalendar({
    mutation: {
      onSuccess: () => {
        notifyMasterDataSuccess("Holiday calendar created")
        invalidateLists()
      },
      onError: (e) => notifyMasterDataError("Create failed", e, "Failed to create calendar."),
    },
  })
  const update = useUpdateHolidayCalendar({
    mutation: {
      onSuccess: (_, v) => {
        notifyMasterDataSuccess("Holiday calendar updated")
        invalidateCalendar(v.path.refId)
      },
      onError: (e) => notifyMasterDataError("Update failed", e, "Failed to update calendar."),
    },
  })
  const remove = useDeleteHolidayCalendar({
    mutation: {
      onSuccess: () => {
        notifyMasterDataSuccess("Holiday calendar deleted")
        invalidateLists()
      },
      onError: (e) => notifyMasterDataError("Delete failed", e, "Failed to delete calendar."),
    },
  })
  const activate = useActivateHolidayCalendar({
    mutation: {
      onSuccess: (_, v) => {
        notifyMasterDataSuccess("Holiday calendar activated")
        invalidateCalendar(v.path.refId)
      },
      onError: (e) => notifyMasterDataError("Activate failed", e, "Failed to activate."),
    },
  })
  const deactivate = useDeactivateHolidayCalendar({
    mutation: {
      onSuccess: (_, v) => {
        notifyMasterDataSuccess("Holiday calendar deactivated")
        invalidateCalendar(v.path.refId)
      },
      onError: (e) => notifyMasterDataError("Deactivate failed", e, "Failed to deactivate."),
    },
  })
  const upsertEntry = useUpsertHolidayEntry({
    mutation: {
      onSuccess: (_, v) => {
        notifyMasterDataSuccess("Holiday entry saved")
        invalidateCalendar(v.path.refId)
      },
      onError: (e) => notifyMasterDataError("Save failed", e, "Failed to save holiday."),
    },
  })
  const removeEntry = useRemoveHolidayEntry({
    mutation: {
      onSuccess: (_, v) => {
        notifyMasterDataSuccess("Holiday entry removed")
        invalidateCalendar(v.path.refId)
      },
      onError: (e) => notifyMasterDataError("Remove failed", e, "Failed to remove holiday."),
    },
  })
  const cloneYear = useCloneHolidayCalendarYear({
    mutation: {
      onSuccess: (res, v) => {
        notifyMasterDataSuccess(
          "Holiday year cloned",
          `Copied ${res.copiedCount}, skipped ${res.skippedCount}, overwritten ${res.overwrittenCount}.`
        )
        void queryClient.invalidateQueries({
          queryKey: getHolidayEntriesByYearQueryKey({
            path: {
              refId: v.body.targetHolidayCalendarRefId,
              year: Number(v.body.targetYear),
            },
          }),
        })
        invalidateCalendar(v.body.targetHolidayCalendarRefId)
      },
      onError: (e) => notifyMasterDataError("Clone failed", e, "Failed to clone year."),
    },
  })

  return { create, update, remove, activate, deactivate, upsertEntry, removeEntry, cloneYear }
}
