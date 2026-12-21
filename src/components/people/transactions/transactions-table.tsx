import type { WorkforceTransactionSummaryDto } from "@/api/generated/types/WorkforceTransactionSummaryDto"
import { TransactionStateBadge } from "@/components/people/shared/people-primitives"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useIsMobile } from "@/hooks/use-mobile"
import {
  formatPeopleDate,
  formatPeopleDateTime,
} from "@/lib/people/people-api-parsers"

export interface TransactionsTableProps {
  items: WorkforceTransactionSummaryDto[]
  onInspect: (transactionRefId: string) => void
}

function TransactionsMobileList({ items, onInspect }: TransactionsTableProps) {
  return (
    <div className="flex flex-col divide-y">
      {items.map((tx) => (
        <div
          key={tx.referenceId}
          role="button"
          tabIndex={0}
          onClick={() => onInspect(tx.referenceId)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              onInspect(tx.referenceId)
            }
          }}
          className="flex flex-col gap-1 px-3.5 py-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="outline" className="text-[11px]">
                {tx.actionType}
              </Badge>
              <TransactionStateBadge state={tx.lifecycleState} />
            </div>
            <span className="text-xs text-muted-foreground">
              {formatPeopleDate(tx.effectiveDateUtc)}
            </span>
          </div>
          <span className="text-sm font-medium">{tx.summary}</span>
          <span className="text-xs text-muted-foreground">
            {tx.sourceChannel} · Recorded {formatPeopleDateTime(tx.recordedOnUtc)}
          </span>
        </div>
      ))}
    </div>
  )
}

export function TransactionsTable(props: TransactionsTableProps) {
  const isMobile = useIsMobile()
  if (isMobile) {
    return <TransactionsMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">Action &amp; Summary</TableHead>
          <TableHead>State</TableHead>
          <TableHead>Effective Date</TableHead>
          <TableHead>Source</TableHead>
          <TableHead className="pr-6">Recorded</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {props.items.map((tx) => (
          <TableRow
            key={tx.referenceId}
            onClick={() => props.onInspect(tx.referenceId)}
            className="cursor-pointer"
          >
            <TableCell className="pl-6">
              <div className="flex flex-col gap-0.5">
                <div className="flex items-center gap-2">
                  <Badge variant="outline">{tx.actionType}</Badge>
                  <span className="font-medium">{tx.summary}</span>
                </div>
                {tx.reasonCode && (
                  <span className="text-xs text-muted-foreground">
                    Reason: {tx.reasonCode}
                  </span>
                )}
              </div>
            </TableCell>
            <TableCell>
              <TransactionStateBadge state={tx.lifecycleState} />
            </TableCell>
            <TableCell className="text-sm">
              {formatPeopleDate(tx.effectiveDateUtc)}
            </TableCell>
            <TableCell className="text-xs text-muted-foreground">
              {tx.sourceChannel}
            </TableCell>
            <TableCell className="pr-6 text-xs text-muted-foreground">
              {formatPeopleDateTime(tx.recordedOnUtc)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
