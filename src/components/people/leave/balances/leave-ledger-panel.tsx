import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { cn } from "cn"
import type { LeaveBalanceDto } from "@/api/generated/types/LeaveBalanceDto"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { useLeaveLedgerTransactionTypeOptions } from "@/hooks/use-leave-options"
import { useLeaveLedgerQuery } from "@/hooks/use-people-leave-balances"
import { getOptionLabel } from "@/hooks/use-time-attendance-options"

export interface LeaveLedgerPanelProps {
  balance: LeaveBalanceDto | null
  leaveTypeName: string
  onOpenChange: (open: boolean) => void
}

function LedgerBody({ balanceId }: Readonly<{ balanceId: string }>) {
  const { t: tPeople } = useTranslation()

  const [pageNumber, setPageNumber] = React.useState(1)
  const query = useLeaveLedgerQuery(balanceId, pageNumber)
  const txTypes = useLeaveLedgerTransactionTypeOptions()
  const items = query.paged.items

  if (query.isLoading) {
    return (
      <div className="flex flex-col gap-2">
        {["a", "b", "c", "d", "e"].map((k) => (
          <Skeleton key={k} className="h-14 rounded-lg" />
        ))}
      </div>
    )
  }
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed p-6 text-center text-xs text-muted-foreground">
        {tPeople("people.text_d695133e83")}
      </div>
    )
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="divide-y rounded-lg border">
        {items.map((entry) => {
          const amount = Number(entry.amount)
          const isPos = amount > 0
          return (
            <div key={entry.refId} className="flex items-start justify-between gap-3 px-3.5 py-2.5">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-[10px]">
                    {getOptionLabel(txTypes.labelMap, entry.transactionType)}
                  </Badge>
                  {entry.expiresAt && (
                    <span className="text-[11px] text-muted-foreground">
                      {tPeople("peopleUi.leaveBalances.ledger.expiresLabel", {
                        date: entry.expiresAt.slice(0, 10),
                      })}
                    </span>
                  )}
                </div>
                {entry.remark && <p className="text-xs text-foreground">{entry.remark}</p>}
                <span className="text-[11px] text-muted-foreground">
                  {new Date(entry.createdAt).toLocaleString()}
                </span>
              </div>
              <span
                className={cn(
                  "shrink-0 font-mono text-sm font-semibold tabular-nums",
                  isPos
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-rose-600 dark:text-rose-400"
                )}
              >
                {isPos ? `+${amount}` : amount}
              </span>
            </div>
          )
        })}
      </div>
      {query.paged.totalPages > 1 && (
        <div className="flex items-center justify-between pt-2">
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={pageNumber <= 1}
            onClick={() => setPageNumber((p) => p - 1)}
          >
            {tPeople("people.text_50f94286ba")}
          </Button>
          <span className="text-xs text-muted-foreground tabular-nums">
            {tPeople("people.text_fb06270f7c")} {pageNumber} {tPeople("people.text_de04fa0e29")}{" "}
            {query.paged.totalPages}
          </span>
          <Button
            type="button"
            size="xs"
            variant="outline"
            disabled={pageNumber >= query.paged.totalPages}
            onClick={() => setPageNumber((p) => p + 1)}
          >
            {tPeople("people.text_bc981983e7")}
          </Button>
        </div>
      )}
    </div>
  )
}

export function LeaveLedgerPanel({
  balance,
  leaveTypeName,
  onOpenChange,
}: Readonly<LeaveLedgerPanelProps>) {
  const { t } = useTranslation()

  return (
    <OrgResponsivePanel
      open={Boolean(balance)}
      onOpenChange={onOpenChange}
      title={t("peopleUi.leaveBalances.ledger.panelTitle", { leaveType: leaveTypeName })}
      description={
        balance
          ? t("peopleUi.leaveBalances.ledger.panelDescription", {
              year: balance.policyYear,
              available: balance.available,
            })
          : undefined
      }
      desktopMaxWidthClass="sm:max-w-lg"
    >
      <ScrollArea className="min-h-0 flex-1">
        <div className="p-4">
          {balance && <LedgerBody key={balance.refId} balanceId={balance.refId} />}
        </div>
      </ScrollArea>
    </OrgResponsivePanel>
  )
}
