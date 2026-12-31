import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { LeaveBalanceDto } from "@/api/generated/types/LeaveBalanceDto"
import { OrgPageHeader } from "@/components/organization/shared/org-page-header"
import {
  LeaveAccrueModal,
  LeaveAdjustModal,
} from "@/components/people/leave/balances/leave-balance-modals"
import {
  BalanceActionButtons,
  BalancesToolbar,
  BalancesViewport,
} from "@/components/people/leave/balances/leave-balances-workspace-parts"
import { LeaveLedgerPanel } from "@/components/people/leave/balances/leave-ledger-panel"
import { ScrollArea } from "@/components/ui/scroll-area"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  useEmployeeLeaveBalancesQuery,
  useLeaveBalanceMutations,
} from "@/hooks/use-people-leave-balances"
import { useLeaveTypesQuery } from "@/hooks/use-people-leave-setup"
import { usePeopleWorkerOptions } from "@/hooks/use-people-lookups"
import { useOrganizationContext } from "@/lib/organization/org-legal-entity-context"
import { resolveWorkerApiId } from "@/lib/people/time-attendance-helpers"

export interface LeaveBalancesWorkspaceProps {
  initialEmployeeId?: string
  initialYear?: number
}

function getLedgerName(
  balance: LeaveBalanceDto | null,
  leaveTypes: ReturnType<typeof useLeaveTypesQuery>["paged"]["items"] extends (infer T)[]
    ? Map<string, T>
    : never,
  fallback: string
) {
  return balance ? (leaveTypes.get(balance.leaveTypeRefId)?.name ?? fallback) : ""
}

function BalancesHeader({
  employeeId,
  onAdjust,
  onAccrue,
}: Readonly<{
  employeeId: string | null
  onAdjust: () => void
  onAccrue: () => void
}>) {
  const { t } = useTranslation()
  return (
    <OrgPageHeader
      title={t("people.text_84ea3feefd")}
      description={t("people.text_4d7292dee2")}
      action={employeeId && <BalanceActionButtons onAdjust={onAdjust} onAccrue={onAccrue} />}
    />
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
  const ledgerName = getLedgerName(
    ledgerBalance,
    leaveTypesById,
    tPeople("peopleUi.leaveRequests.leaveFallback")
  )

  const openAdjust = () => setModal({ kind: "adjust", leaveTypeId: null })
  const openAccrue = () => setModal({ kind: "accrue", leaveTypeId: null })
  const closeModal = () => setModal({ kind: null, leaveTypeId: null })

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
      <BalancesHeader employeeId={employeeId} onAdjust={openAdjust} onAccrue={openAccrue} />
      <BalancesToolbar
        employeeId={employeeId}
        workerOptions={workerOptions}
        policyYear={policyYear}
        isMobile={isMobile}
        onEmployeeChange={setPickedEmployeeId}
        onYearChange={(delta) => setPolicyYear((y) => y + delta)}
        onAdjust={openAdjust}
        onAccrue={openAccrue}
      />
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
            onOpenChange={(o) => !o && closeModal()}
            onAccrue={mutations.accrueBalance}
          />
          <LeaveAdjustModal
            open={modal.kind === "adjust"}
            employeeId={employeeId}
            policyYear={policyYear}
            defaultLeaveTypeId={modal.leaveTypeId}
            leaveTypes={leaveTypesQuery.paged.items}
            isPending={mutations.isAdjusting}
            onOpenChange={(o) => !o && closeModal()}
            onAdjust={mutations.adjustBalance}
          />
        </>
      )}
    </div>
  )
}
