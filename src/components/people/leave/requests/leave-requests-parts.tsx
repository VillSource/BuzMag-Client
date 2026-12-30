import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { cn } from "cn"
import { InboxIcon, PlusIcon } from "lucide-react"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgEmptyState, OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { DateRangePicker } from "@/components/shared/date-range-picker"
import { LabeledSelect } from "@/components/shared/labeled-select"
import { OptionSelect } from "@/components/shared/option-select"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { useLeaveDayPortionOptions, useLeaveUnitTypeOptions } from "@/hooks/use-leave-options"
import { getOptionLabel } from "@/hooks/use-time-attendance-options"
import { formatOrgError } from "@/lib/organization/org-api-parsers"
import { formatLeaveUnits, getLeaveStatusClassName } from "@/lib/people/leave-helpers"

export function LeaveRequestsToolbar({
  isMobile,
  statusFilter,
  employeeFilter,
  leaveTypeFilter,
  dateRange,
  workerOptions,
  leaveTypeOptions,
  statusOptions,
  onStatusChange,
  onEmployeeChange,
  onLeaveTypeChange,
  onDateRangeChange,
  onCreate,
}: Readonly<{
  isMobile: boolean
  statusFilter: string
  employeeFilter: string | null
  leaveTypeFilter: string | null
  dateRange: { fromDate: string; toDate: string }
  workerOptions: UnifiedOptionItemDto[]
  leaveTypeOptions: Array<{ value: string; label: string }>
  statusOptions: UnifiedOptionItemDto[]
  onStatusChange: (v: string) => void
  onEmployeeChange: (v: string | null) => void
  onLeaveTypeChange: (v: string | null) => void
  onDateRangeChange: (r: { fromDate: string; toDate: string }) => void
  onCreate: () => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-col gap-2 border-b px-4 py-2.5 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {[{ value: "ALL", label: tPeople("people.review.all") }, ...statusOptions].map((opt) => (
            <Button
              key={opt.value}
              type="button"
              size="xs"
              variant={statusFilter === opt.value ? "secondary" : "ghost"}
              onClick={() => onStatusChange(opt.value)}
            >
              {opt.label}
            </Button>
          ))}
        </div>
        {isMobile && (
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            {tPeople("people.text_0f35f42bf1")}
          </Button>
        )}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <PeopleLegalEntityFilter className="w-44" />
        <div className="w-52">
          <OptionSelect
            value={employeeFilter}
            onChange={onEmployeeChange}
            options={workerOptions}
            filterLocally
            clearable
            placeholder={tPeople("people.text_f19073c08f")}
            title={tPeople("people.text_0304a5ec3b")}
          />
        </div>
        <LabeledSelect
          value={leaveTypeFilter}
          onValueChange={onLeaveTypeChange}
          options={leaveTypeOptions}
          emptyOptionLabel={tPeople("people.text_6874ae4085")}
          ariaLabel={tPeople("people.text_32d0e63d79")}
          className="w-44"
        />
        <DateRangePicker
          fromDate={dateRange.fromDate}
          toDate={dateRange.toDate}
          onChange={onDateRangeChange}
          placeholder={tPeople("people.text_92e4460b28")}
          ariaLabel={tPeople("people.text_92e4460b28")}
          className="w-56"
        />
      </div>
    </div>
  )
}

export function LeaveRequestsListBody({
  items,
  isLoading,
  isError,
  error,
  workerNameById,
  leaveTypeNameById,
  statusLabels,
  onRetry,
  onCreate,
  onSelect,
}: Readonly<{
  items: LeaveRequestDto[]
  isLoading: boolean
  isError: boolean
  error: unknown
  workerNameById: Map<string, string>
  leaveTypeNameById: Map<string, string>
  statusLabels: Record<string, string>
  onRetry: () => void
  onCreate: () => void
  onSelect: (id: string) => void
}>) {
  const { t: tPeople } = useTranslation()

  const portionEnum = useLeaveDayPortionOptions()
  const unitEnum = useLeaveUnitTypeOptions()
  if (isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {["a", "b", "c", "d", "e"].map((k) => (
          <Skeleton key={k} className="h-16 rounded-lg" />
        ))}
      </div>
    )
  }
  if (isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_f183f14227")}
        description={formatOrgError(error, tPeople("people.text_04b28b8b42"))}
        onRetry={onRetry}
      />
    )
  }
  if (items.length === 0) {
    return (
      <OrgEmptyState
        icon={<InboxIcon className="size-6" />}
        title={tPeople("people.text_edb1340877")}
        description={tPeople("people.text_157e4b7c80")}
        action={
          <Button size="sm" onClick={onCreate}>
            <PlusIcon />
            {tPeople("people.text_a3a2cf5d42")}
          </Button>
        }
      />
    )
  }
  return (
    <div className="divide-y rounded-xl border bg-card">
      {items.map((req) => (
        <button
          key={req.refId}
          type="button"
          onClick={() => onSelect(req.refId)}
          className="flex w-full flex-wrap items-center justify-between gap-3 px-4 py-3 text-left hover:bg-muted/40"
        >
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs text-muted-foreground">{req.requestNo}</span>
              <span className="truncate text-sm font-semibold">
                {workerNameById.get(req.employeeRefId) ?? req.employeeRefId}
              </span>
              <Badge
                variant="outline"
                className={cn("h-5 text-[10px]", getLeaveStatusClassName(req.status))}
              >
                {getOptionLabel(statusLabels, req.status)}
              </Badge>
            </div>
            <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
              <span>
                {leaveTypeNameById.get(req.leaveTypeRefId) ??
                  tPeople("peopleUi.leaveRequests.leaveFallback")}
              </span>
              <span>
                · {req.startDate.slice(0, 10)} → {req.endDate.slice(0, 10)}
              </span>
              <span>· {getOptionLabel(portionEnum.labelMap, req.portion)}</span>
            </div>
          </div>
          <Badge variant="secondary" className="font-mono text-xs">
            {formatLeaveUnits(req.totalUnits, getOptionLabel(unitEnum.labelMap, req.unitType))}
          </Badge>
        </button>
      ))}
    </div>
  )
}
