import * as React from "react"
import { useEnumEffectiveDayTypes } from "@/api/generated/hooks/timeAttendance/useEnumEffectiveDayTypes"
import { useEnumHolidayBehaviors } from "@/api/generated/hooks/timeAttendance/useEnumHolidayBehaviors"
import { useEnumRosterEntryTypes } from "@/api/generated/hooks/timeAttendance/useEnumRosterEntryTypes"
import { useEnumRosterStatuses } from "@/api/generated/hooks/timeAttendance/useEnumRosterStatuses"
import { useEnumScheduleModes } from "@/api/generated/hooks/timeAttendance/useEnumScheduleModes"
import { useEnumScheduleResolutionSources } from "@/api/generated/hooks/timeAttendance/useEnumScheduleResolutionSources"
import { useLookupScheduleTemplates } from "@/api/generated/hooks/timeAttendance/useLookupScheduleTemplates"
import { useLookupShifts } from "@/api/generated/hooks/timeAttendance/useLookupShifts"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { parseUnifiedOptions } from "@/lib/people/people-api-parsers"
import { formatEnumLabel } from "@/lib/people/time-attendance-helpers"

const ENUM_STALE_TIME = 30 * 60 * 1000
const LOOKUP_STALE_TIME = 60 * 1000

export function toLabeledOptions(options: readonly UnifiedOptionItemDto[]) {
  return options.map((opt) => {
    const meta = opt.metadata as Record<string, unknown> | undefined
    return {
      value: opt.value,
      label: opt.label,
      disabled: opt.disable,
      colorHex: typeof meta?.colorHex === "string" ? meta.colorHex : undefined,
    }
  })
}

export function buildOptionLabelLookup(
  options: readonly UnifiedOptionItemDto[]
): Record<string, string> {
  const map: Record<string, string> = {}
  for (const opt of options) {
    map[opt.value] = opt.label
  }
  return map
}

export function getOptionLabel(
  labelMap: Record<string, string>,
  value: string | null | undefined
): string {
  if (!value) {
    return "—"
  }
  return labelMap[value] ?? formatEnumLabel(value)
}

function useFormattedEnum(query: {
  data: unknown
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  refetch: () => unknown
}) {
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data),
    [query.data]
  )
  const labelMap = React.useMemo(
    () => buildOptionLabelLookup(options),
    [options]
  )
  const selectOptions = React.useMemo(
    () => toLabeledOptions(options),
    [options]
  )
  return { ...query, options, selectOptions, labelMap }
}

export function useScheduleModeOptions(enabled = true) {
  const query = useEnumScheduleModes(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  return useFormattedEnum(query)
}

export function useHolidayBehaviorOptions(enabled = true) {
  const query = useEnumHolidayBehaviors(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  return useFormattedEnum(query)
}

export function useRosterEntryTypeOptions(enabled = true) {
  const query = useEnumRosterEntryTypes(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  return useFormattedEnum(query)
}

export function useRosterStatusOptions(enabled = true) {
  const query = useEnumRosterStatuses(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  return useFormattedEnum(query)
}

export function useEffectiveDayTypeOptions(enabled = true) {
  const query = useEnumEffectiveDayTypes(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  return useFormattedEnum(query)
}

export function useScheduleResolutionSourceOptions(enabled = true) {
  const query = useEnumScheduleResolutionSources(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  return useFormattedEnum(query)
}

export function useShiftLookupOptions(params?: {
  keyword?: string
  isActive?: boolean
  pageSize?: number
  enabled?: boolean
}) {
  const query = useLookupShifts(
    {
      query: {
        PageNumber: 1,
        PageSize: params?.pageSize ?? 100,
        Keyword: params?.keyword?.trim() || undefined,
        IsActive: params?.isActive,
      },
    },
    { query: { enabled: params?.enabled ?? true, staleTime: LOOKUP_STALE_TIME } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data),
    [query.data]
  )
  const selectOptions = React.useMemo(
    () => toLabeledOptions(options),
    [options]
  )
  return { ...query, options, selectOptions }
}

export function useScheduleTemplateLookupOptions({
  keyword = "",
  scheduleMode = null,
  isActive,
  pageSize = 100,
  enabled = true,
}: {
  keyword?: string
  scheduleMode?: string | null
  isActive?: boolean
  pageSize?: number
  enabled?: boolean
} = {}) {
  const query = useLookupScheduleTemplates(
    {
      query: {
        PageNumber: 1,
        PageSize: pageSize,
        Keyword: keyword.trim() || undefined,
        ScheduleMode: scheduleMode || undefined,
        IsActive: isActive,
      },
    },
    { query: { enabled, staleTime: LOOKUP_STALE_TIME } }
  )
  const options = React.useMemo(
    () => parseUnifiedOptions(query.data),
    [query.data]
  )
  const selectOptions = React.useMemo(
    () => toLabeledOptions(options),
    [options]
  )
  return { ...query, options, selectOptions }
}
