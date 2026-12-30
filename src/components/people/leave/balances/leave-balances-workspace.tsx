import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { ChevronLeftIcon, ChevronRightIcon, PlusIcon, SlidersHorizontalIcon } from "lucide-react"
import type { LeaveBalanceDto } from "@/api/generated/types/LeaveBalanceDto"
import type { LeaveTypeDto } from "@/api/generated/types/LeaveTypeDto"
import { OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import { LeaveBalanceCards } from "@/components/people/leave/balances/leave-balance-cards"
import {
  LeaveAccrueModal,
  LeaveAdjustModal,
} from "@/components/people/leave/balances/leave-balance-modals"
import { LeaveLedgerPanel } from "@/components/people/leave/balances/leave-ledger-panel"
import { PeopleLegalEntityFilter } from "@/components/people/shared/people-primitives"
import { OptionSelect } from "@/components/shared/option-select"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  useEmployeeLeaveBalancesQuery,
  useLeaveBalanceMutations,
} from "@/hooks/use-people-leave-balances"
import { useLeaveTypesQuery } from "@/hooks/use-people-leave-setup"
import { usePeopleWorkerOptions } from "@/hooks/use-people-lookups"
import { formatOrgError } from "@/lib/organization/org-api-parsers"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"
import { resolveWorkerApiId } from "@/lib/people/time-attendance-helpers"

export interface LeaveBalancesWorkspaceProps {
  initialEmployeeId?: string
  initialYear?: number
}

function BalancesViewport({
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

function BalanceActionButtons({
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

export function LeaveBalancesWorkspace({
  initialEmployeeId,
  initialYear,
}: Readonly<LeaveBalancesWorkspaceProps>) {
  const { t: tPeople } = useTranslation()

  const isMobile = useIsMobile()
  const { activeLegalEntityRefId } = useOrganizationContext()
  const [pickedEmployeeId, setPickedEmployeeId] = React.useState<string | null>(
    initialEmployeeId ?? null
  )
  const [policyYear, setPolicyYear] = React.useState(() => initialYear ?? new Date().getFullYear())
  const [ledgerBalance, setLedgerBalance] = React.useState<LeaveBalanceDto | null>(null)
  const [modal, setModal] = React.useState<{
    kind: "accrue" | "adjust" | null
    leaveTypeId: string | null
  }>({ kind: null, leaveTypeId: null })

  const workersQuery = usePeopleWorkerOptions({ legalEntityRefId: activeLegalEntityRefId })
  const workerOptions = React.useMemo(
    () => workersQuery.options.map((w) => ({ ...w, value: resolveWorkerApiId(w) })),
    [workersQuery.options]
  )
  const employeeId = pickedEmployeeId ?? workerOptions[0]?.value ?? null
  const leaveTypesQuery = useLeaveTypesQuery()
  const balancesQuery = useEmployeeLeaveBalancesQuery(employeeId, policyYear)
  const mutations = useLeaveBalanceMutations()
  const leaveTypesById = React.useMemo(
    () => new Map(leaveTypesQuery.paged.items.map((lt) => [lt.refId, lt])),
    [leaveTypesQuery.paged.items]
  )
  const ledgerName = React.useMemo(() => {
    if (!ledgerBalance) return ""
    return (
      leaveTypesById.get(ledgerBalance.leaveTypeRefId)?.name ??
      tPeople("peopleUi.leaveRequests.leaveFallback")
    )
  }, [ledgerBalance, leaveTypesById, tPeople])

  const openAdjust = () => setModal({ kind: "adjust", leaveTypeId: null })
  const openAccrue = () => setModal({ kind: "accrue", leaveTypeId: null })

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <OrgPageHeader
        title={tPeople("people.text_84ea3feefd")}
        description={tPeople("people.text_4d7292dee2")}
        action={employeeId && <BalanceActionButtons onAdjust={openAdjust} onAccrue={openAccrue} />}
      />
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-6">
        <div className="flex flex-wrap items-center gap-2">
          <PeopleLegalEntityFilter className="w-44" />
          <div className="w-64 sm:w-72">
            <OptionSelect
              value={employeeId}
              onChange={(v) => setPickedEmployeeId(v)}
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
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => setPolicyYear((y) => y - 1)}
            >
              <ChevronLeftIcon className="size-4" />
            </Button>
            <span className="min-w-16 text-center text-sm font-semibold tabular-nums">
              {policyYear}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              onClick={() => setPolicyYear((y) => y + 1)}
            >
              <ChevronRightIcon className="size-4" />
            </Button>
          </div>
          {isMobile && employeeId && (
            <BalanceActionButtons onAdjust={openAdjust} onAccrue={openAccrue} />
          )}
        </div>
      </div>
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4 sm:p-6">
          <BalancesViewport
            employeeId={employeeId}
            isLoading={balancesQuery.isLoading}
            isError={balancesQuery.isError}
            error={balancesQuery.error}
            balances={balancesQuery.data ?? []}
            leaveTypesById={leaveTypesById}
            onRetry={() => void balancesQuery.refetch()}
            onOpenLedger={setLedgerBalance}
            onAccrue={(leaveTypeId) => setModal({ kind: "accrue", leaveTypeId })}
            onAdjust={(leaveTypeId) => setModal({ kind: "adjust", leaveTypeId })}
          />
        </div>
      </ScrollArea>
      <LeaveLedgerPanel
        balance={ledgerBalance}
        leaveTypeName={ledgerName}
        onOpenChange={(o) => !o && setLedgerBalance(null)}
      />
      {employeeId && (
        <>
          <LeaveAccrueModal
            open={modal.kind === "accrue"}
            employeeId={employeeId}
            policyYear={policyYear}
            defaultLeaveTypeId={modal.leaveTypeId}
            leaveTypes={leaveTypesQuery.paged.items}
            isPending={mutations.isAccruing}
            onOpenChange={(o) => !o && setModal({ kind: null, leaveTypeId: null })}
            onAccrue={mutations.accrueBalance}
          />
          <LeaveAdjustModal
            open={modal.kind === "adjust"}
            employeeId={employeeId}
            policyYear={policyYear}
            defaultLeaveTypeId={modal.leaveTypeId}
            leaveTypes={leaveTypesQuery.paged.items}
            isPending={mutations.isAdjusting}
            onOpenChange={(o) => !o && setModal({ kind: null, leaveTypeId: null })}
            onAdjust={mutations.adjustBalance}
          />
        </>
      )}
    </div>
  )
}
