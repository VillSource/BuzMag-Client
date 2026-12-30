import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { cn } from "cn"
import { ExternalLinkIcon } from "lucide-react"
import type { LeaveBalanceDto } from "@/api/generated/types/LeaveBalanceDto"
import type { LeaveRequestDto } from "@/api/generated/types/LeaveRequestDto"
import { OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useLeaveRequestStatusOptions } from "@/hooks/use-leave-options"
import { useEmployeeLeaveBalancesQuery } from "@/hooks/use-people-leave-balances"
import { useLeaveRequestsListQuery } from "@/hooks/use-people-leave-requests"
import { useLeaveTypesQuery } from "@/hooks/use-people-leave-setup"
import { getOptionLabel } from "@/hooks/use-time-attendance-options"
import { formatOrgError } from "@/lib/organization/org-api-parsers"
import { formatLeaveUnits, getLeaveStatusClassName } from "@/lib/people/leave-helpers"

function BalancesGrid({
  balances,
  isLoading,
  isError,
  error,
  year,
  leaveTypeNameById,
  onRetry,
}: Readonly<{
  balances: LeaveBalanceDto[]
  isLoading: boolean
  isError: boolean
  error: unknown
  year: number
  leaveTypeNameById: Map<string, string>
  onRetry: () => void
}>) {
  const { t: tPeople } = useTranslation()

  if (isLoading) return <Skeleton className="h-20 w-full rounded-lg" />
  if (isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_375a2d4066")}
        description={formatOrgError(error, tPeople("peopleUi.shared.loadErrorPermissions"))}
        onRetry={onRetry}
      />
    )
  }
  if (balances.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
        {tPeople("people.text_241c510414")} {year}.
      </div>
    )
  }
  return (
    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
      {balances.map((bal) => (
        <div
          key={bal.refId}
          className="flex items-center justify-between rounded-lg border p-3 text-xs"
        >
          <div>
            <div className="font-medium">
              {leaveTypeNameById.get(bal.leaveTypeRefId) ??
                tPeople("peopleUi.leaveRequests.leaveFallback")}
            </div>
            <div className="text-[11px] text-muted-foreground">
              {tPeople("people.text_02c0e4a1da")} {bal.used} {tPeople("people.text_7de04d8e98")}{" "}
              {bal.pending}
            </div>
          </div>
          <div className="text-right">
            <div className="text-base font-bold tabular-nums">
              {formatLeaveUnits(bal.available)}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {tPeople("people.text_389d90d31e")}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}

function RecentRequestsList({
  requests,
  isLoading,
  isError,
  error,
  leaveTypeNameById,
  onRetry,
}: Readonly<{
  requests: LeaveRequestDto[]
  isLoading: boolean
  isError: boolean
  error: unknown
  leaveTypeNameById: Map<string, string>
  onRetry: () => void
}>) {
  const { t: tPeople } = useTranslation()

  const statusEnum = useLeaveRequestStatusOptions()
  if (isLoading) return <Skeleton className="h-20 w-full rounded-lg" />
  if (isError) {
    return (
      <OrgErrorState
        title={tPeople("people.text_f183f14227")}
        description={formatOrgError(error, tPeople("peopleUi.shared.loadErrorPermissions"))}
        onRetry={onRetry}
      />
    )
  }
  if (requests.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-4 text-center text-xs text-muted-foreground">
        {tPeople("people.text_6869817401")}
      </div>
    )
  }
  return (
    <div className="divide-y rounded-lg border">
      {requests.map((req) => (
        <div
          key={req.refId}
          className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs"
        >
          <div className="flex flex-col gap-0.5">
            <span className="font-medium">
              {leaveTypeNameById.get(req.leaveTypeRefId) ??
                tPeople("peopleUi.leaveRequests.leaveFallback")}{" "}
              · {formatLeaveUnits(req.totalUnits, req.unitType)}
            </span>
            <span className="text-[11px] text-muted-foreground">
              {req.startDate.slice(0, 10)} → {req.endDate.slice(0, 10)}
            </span>
          </div>
          <Badge
            variant="outline"
            className={cn("h-5 text-[10px]", getLeaveStatusClassName(req.status))}
          >
            {getOptionLabel(statusEnum.labelMap, req.status)}
          </Badge>
        </div>
      ))}
    </div>
  )
}

export function WorkerLeaveTab({
  workRelationshipRefId,
}: Readonly<{ workRelationshipRefId: string }>) {
  const { t: tPeople } = useTranslation()

  const navigate = useNavigate()
  const [year] = React.useState(() => new Date().getFullYear())
  const leaveTypesQuery = useLeaveTypesQuery()
  const balancesQuery = useEmployeeLeaveBalancesQuery(workRelationshipRefId, year)
  const requestsQuery = useLeaveRequestsListQuery({
    pageNumber: 1,
    pageSize: 10,
    employeeId: workRelationshipRefId,
  })

  const leaveTypeNameById = React.useMemo(
    () => new Map(leaveTypesQuery.paged.items.map((lt) => [lt.refId, lt.name])),
    [leaveTypesQuery.paged.items]
  )

  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center justify-end gap-2">
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              void navigate({
                to: "/people/leave-balances",
                search: { employeeId: workRelationshipRefId, year },
              })
            }
          >
            <ExternalLinkIcon className="size-3" />
            {tPeople("people.text_6047c3d135")}
          </Button>
          <Button
            size="xs"
            variant="outline"
            onClick={() =>
              void navigate({
                to: "/people/leave-requests",
                search: { employeeId: workRelationshipRefId, status: undefined },
              })
            }
          >
            <ExternalLinkIcon className="size-3" />
            {tPeople("people.text_8ddb8c0be1")}
          </Button>
        </div>
        <section className="flex flex-col gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {year} {tPeople("people.text_84ea3feefd")}
          </h4>
          <BalancesGrid
            balances={balancesQuery.data ?? []}
            isLoading={balancesQuery.isLoading}
            isError={balancesQuery.isError}
            error={balancesQuery.error}
            year={year}
            leaveTypeNameById={leaveTypeNameById}
            onRetry={() => void balancesQuery.refetch()}
          />
        </section>
        <section className="flex flex-col gap-2">
          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            {tPeople("people.text_c9245ff25e")}
          </h4>
          <RecentRequestsList
            requests={requestsQuery.paged.items}
            isLoading={requestsQuery.isLoading}
            isError={requestsQuery.isError}
            error={requestsQuery.error}
            leaveTypeNameById={leaveTypeNameById}
            onRetry={() => void requestsQuery.refetch()}
          />
        </section>
      </div>
    </ScrollArea>
  )
}
