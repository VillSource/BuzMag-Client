import * as React from "react"
import { useEnumAccrualTypes } from "@/api/generated/hooks/leave/useEnumAccrualTypes"
import { useEnumLeaveDayPortions } from "@/api/generated/hooks/leave/useEnumLeaveDayPortions"
import { useEnumLeaveLedgerTransactionTypes } from "@/api/generated/hooks/leave/useEnumLeaveLedgerTransactionTypes"
import { useEnumLeaveRequestStatuses } from "@/api/generated/hooks/leave/useEnumLeaveRequestStatuses"
import { useEnumLeaveUnitTypes } from "@/api/generated/hooks/leave/useEnumLeaveUnitTypes"
import { useEnumWorkflowDispatchStatuses } from "@/api/generated/hooks/leave/useEnumWorkflowDispatchStatuses"
import { useLookupLeavePolicies } from "@/api/generated/hooks/leave/useLookupLeavePolicies"
import { useLookupLeaveTypes } from "@/api/generated/hooks/leave/useLookupLeaveTypes"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { buildOptionLabelLookup, toLabeledOptions } from "@/hooks/use-time-attendance-options"
import { parseUnifiedOptions } from "@/lib/people/people-api-parsers"

const ENUM_STALE_TIME = 30 * 60 * 1000
const LOOKUP_STALE_TIME = 60 * 1000

export interface LeaveTypeLookupMeta {
  allowFullDay: boolean
  allowHalfDay: boolean
  allowHour: boolean
  requiresAttachment: boolean
  isPaid: boolean
  isCompOff: boolean
}

function readBooleanFlag(value: unknown, fallback = false): boolean {
  if (typeof value === "boolean") return value
  if (typeof value !== "string") return fallback
  const normalized = value.trim().toLowerCase()
  if (normalized === "true") return true
  if (normalized === "false") return false
  return fallback
}

export function readLeaveTypeMetadata(
  option: UnifiedOptionItemDto | null | undefined
): LeaveTypeLookupMeta | null {
  if (!option) {
    return null
  }
  const meta = (option.metadata ?? {}) as Record<string, unknown>
  return {
    allowFullDay: readBooleanFlag(meta.allowFullDay, true),
    allowHalfDay: readBooleanFlag(meta.allowHalfDay),
    allowHour: readBooleanFlag(meta.allowHour),
    requiresAttachment: readBooleanFlag(meta.requiresAttachment),
    isPaid: readBooleanFlag(meta.isPaid),
    isCompOff: readBooleanFlag(meta.isCompOff),
  }
}

export function filterLeaveDayPortionsByMeta(
  options: readonly UnifiedOptionItemDto[],
  meta: LeaveTypeLookupMeta | null
): UnifiedOptionItemDto[] {
  if (!meta) {
    return [...options]
  }
  return options.filter((opt) => {
    const code = opt.value.trim().toUpperCase()
    if (code === "FULL_DAY") return meta.allowFullDay
    if (code === "HOURS" || code === "HOURLY") return meta.allowHour
    return meta.allowHalfDay && (code === "FIRST_HALF" || code === "SECOND_HALF")
  })
}

function useFormattedLeaveEnum(query: {
  data: unknown
  isLoading: boolean
  isFetching: boolean
  isError: boolean
  refetch: () => unknown
}) {
  const options = React.useMemo(() => parseUnifiedOptions(query.data), [query.data])
  const labelMap = React.useMemo(() => buildOptionLabelLookup(options), [options])
  const selectOptions = React.useMemo(() => toLabeledOptions(options), [options])
  return { ...query, options, selectOptions, labelMap }
}

export function useLeaveUnitTypeOptions(enabled = true) {
  const query = useEnumLeaveUnitTypes({}, { query: { enabled, staleTime: ENUM_STALE_TIME } })
  return useFormattedLeaveEnum(query)
}

export function useLeaveDayPortionOptions(enabled = true) {
  const query = useEnumLeaveDayPortions({}, { query: { enabled, staleTime: ENUM_STALE_TIME } })
  return useFormattedLeaveEnum(query)
}

export function useAccrualTypeOptions(enabled = true) {
  const query = useEnumAccrualTypes({}, { query: { enabled, staleTime: ENUM_STALE_TIME } })
  return useFormattedLeaveEnum(query)
}

export function useLeaveLedgerTransactionTypeOptions(enabled = true) {
  const query = useEnumLeaveLedgerTransactionTypes(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  return useFormattedLeaveEnum(query)
}

export function useLeaveRequestStatusOptions(enabled = true) {
  const query = useEnumLeaveRequestStatuses({}, { query: { enabled, staleTime: ENUM_STALE_TIME } })
  return useFormattedLeaveEnum(query)
}

export function useWorkflowDispatchStatusOptions(enabled = true) {
  const query = useEnumWorkflowDispatchStatuses(
    {},
    { query: { enabled, staleTime: ENUM_STALE_TIME } }
  )
  return useFormattedLeaveEnum(query)
}

export function useLeaveTypeLookupOptions(params?: {
  keyword?: string
  isActive?: boolean
  pageSize?: number
  enabled?: boolean
}) {
  const query = useLookupLeaveTypes(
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
  const options = React.useMemo(() => parseUnifiedOptions(query.data), [query.data])
  const selectOptions = React.useMemo(() => toLabeledOptions(options), [options])
  const labelMap = React.useMemo(() => buildOptionLabelLookup(options), [options])
  return { ...query, options, selectOptions, labelMap }
}

export function useLeavePolicyLookupOptions({
  keyword = "",
  leaveTypeRefId = null,
  isActive,
  pageSize = 100,
  enabled = true,
}: {
  keyword?: string
  leaveTypeRefId?: string | null
  isActive?: boolean
  pageSize?: number
  enabled?: boolean
} = {}) {
  const query = useLookupLeavePolicies(
    {
      query: {
        PageNumber: 1,
        PageSize: pageSize,
        Keyword: keyword.trim() || undefined,
        LeaveTypeRefId: leaveTypeRefId || undefined,
        IsActive: isActive,
      },
    },
    { query: { enabled, staleTime: LOOKUP_STALE_TIME } }
  )
  const options = React.useMemo(() => parseUnifiedOptions(query.data), [query.data])
  const selectOptions = React.useMemo(() => toLabeledOptions(options), [options])
  return { ...query, options, selectOptions }
}
