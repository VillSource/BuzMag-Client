import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, SlidersHorizontalIcon } from "lucide-react"
import type { LeaveBalanceDto } from "@/api/generated/types/LeaveBalanceDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import type { UnifiedOptionItemDto } from "@/api/generated/types/UnifiedOptionItemDto"
import { OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { LeaveBalanceCards } from "@/components/people/leave/balances/leave-balance-cards"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { OptionSelect } from "@/components/shared/option-select"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { formatOrgError } from "@/lib/organization/org-api-parsers"

export function BalanceActionButtons({
  onAdjust,
  onAccrue,
}: Readonly<{
  onAdjust: () => void
  onAccrue: () => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex items-center gap-2">
      <Button size="sm" variant="outline" onClick={onAdjust}>
        <SlidersHorizontalIcon />
        {tPeople("people.text_ab166bd5e8")}
      </Button>
      <Button size="sm" onClick={onAccrue}>
        <PlusIcon />
        {tPeople("people.text_64005b46a5")}
      </Button>
    </div>
  )
}

export function BalancesToolbar({
  employeeId,
  workerOptions,
  policyYear,
  isMobile,
  onEmployeeChange,
  onYearChange,
  onAdjust,
  onAccrue,
}: Readonly<{
  employeeId: string | null
  workerOptions: UnifiedOptionItemDto[]
  policyYear: number
  isMobile: boolean
  onEmployeeChange: (value: string | null) => void
  onYearChange: (delta: number) => void
  onAdjust: () => void
  onAccrue: () => void
}>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
      <div className="flex flex-wrap items-center gap-2">
        <PeopleLegalEntityFilter className="w-44" />
        <div className="w-64 sm:w-72">
          <OptionSelect
            value={employeeId}
            onChange={onEmployeeChange}
            options={workerOptions}
            filterLocally
            clearable={false}
            placeholder={tPeople("people.text_852ebe7116")}
            title={tPeople("people.text_949a892d2f")}
          />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5">
          <Button type="button" variant="outline" size="icon-sm" onClick={() => onYearChange(-1)}>
            <ChevronLeftIcon className="size-4" />
          </Button>
          <span className="min-w-16 text-center text-sm font-semibold tabular-nums">
            {policyYear}
          </span>
          <Button type="button" variant="outline" size="icon-sm" onClick={() => onYearChange(1)}>
            <ChevronRightIcon className="size-4" />
          </Button>
        </div>
        {isMobile && employeeId && <BalanceActionButtons onAdjust={onAdjust} onAccrue={onAccrue} />}
      </div>
    </div>
  )
}

export function BalancesViewport({
  employeeId,
  isLoading,
  isError,
  error,
  balances,
  leaveTypesById,
  onRetry,
  onOpenLedger,
  onAccrue,
  onAdjust,
}: Readonly<{
  employeeId: string | null
  isLoading: boolean
  isError: boolean
  error: unknown
  balances: LeaveBalanceDto[]
  leaveTypesById: Map<string, LeaveTypeDto>
  onRetry: () => void
  onOpenLedger: (b: LeaveBalanceDto) => void
  onAccrue: (ltId: string) => void
  onAdjust: (ltId: string) => void
}>) {
  const { t: tPeople } = useTranslation()

  if (!employeeId) {
    return (
      <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
        {tPeople("people.text_d72c1370a1")}
      </div>
    )
  }
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {["a", "b", "c"].map((k) => (
          <Skeleton key={k} className="h-44 rounded-xl" />
        ))}
      </div>
    )
  }
  if (isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_375a2d4066")}
        description={formatOrgError(error, tPeople("peopleUi.shared.loadErrorPermissionsRetry"))}
        onRetry={onRetry}
      />
    )
  }
  return (
    <LeaveBalanceCards
      balances={balances}
      leaveTypesById={leaveTypesById}
      onOpenLedger={onOpenLedger}
      onAccrue={onAccrue}
      onAdjust={onAdjust}
    />
  )
}
