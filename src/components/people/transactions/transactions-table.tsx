import { useTranslation } from "react-i18next"
import "@/lib/i18n"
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
import { formatPeopleDate, formatPeopleDateTime } from "@/lib/people/people-api-parsers"

export interface TransactionsTableProps {
  items: WorkforceTransactionSummaryDto[]
  onInspect: (transactionRefId: string) => void
}

function TransactionsMobileList({ items, onInspect }: Readonly<TransactionsTableProps>) {
  const { t: tPeople } = useTranslation()

  return (
    <div className="flex flex-col divide-y">
      {items.map((tx) => (
        <button
          key={tx.referenceId}
          type="button"
          onClick={() => onInspect(tx.referenceId)}
          className="flex flex-col gap-1 px-3.5 py-3 text-left"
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
            {tx.sourceChannel} {tPeople("people.text_34f8ba5165")}{" "}
            {formatPeopleDateTime(tx.recordedOnUtc)}
          </span>
        </button>
      ))}
    </div>
  )
}

export function TransactionsTable(props: Readonly<TransactionsTableProps>) {
  const { t: tPeople } = useTranslation()

  const isMobile = useIsMobile()
  if (isMobile) {
    return <TransactionsMobileList {...props} />
  }

  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead className="pl-6">
            {tPeople("peopleUi.transactions.columns.actionSummary")}
          </TableHead>
          <TableHead>{tPeople("people.text_a725020675")}</TableHead>
          <TableHead>{tPeople("people.text_120d939851")}</TableHead>
          <TableHead>{tPeople("people.text_6da13addb0")}</TableHead>
          <TableHead className="pr-6">{tPeople("people.text_d5383ea7af")}</TableHead>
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
                    {tPeople("people.text_2c25e64f53")} {tx.reasonCode}
                  </span>
                )}
              </div>
            </TableCell>
            <TableCell>
              <TransactionStateBadge state={tx.lifecycleState} />
            </TableCell>
            <TableCell className="text-sm">{formatPeopleDate(tx.effectiveDateUtc)}</TableCell>
            <TableCell className="text-xs text-muted-foreground">{tx.sourceChannel}</TableCell>
            <TableCell className="pr-6 text-xs text-muted-foreground">
              {formatPeopleDateTime(tx.recordedOnUtc)}
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  )
}
