import { useTranslation } from "react-i18next"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { TableCell, TableRow } from "@/components/ui/table"
import { ItemContent, ItemDescription, ItemActions } from "@/components/ui/item"
import type { ApprovalRow } from "@/lib/approvals/approval-types"
import { formatApprovalTimestamp } from "@/lib/approvals/approval-snapshot-parsers"

function date(value: string | null) {
  return formatApprovalTimestamp(value).replace(/(\d{1,2}:\d{2}) (AM|PM)/i, "$1\u00a0$2")
}
export function DocumentStatus({ status }: { status: ApprovalRow["status"] }) {
  const { t } = useTranslation()
  const normal = status === "Approved" ? "default" : "secondary"
  const danger = status === "Rejected" || status === "Faulted"
  return <Badge variant={danger ? "destructive" : normal}>{t("review." + status)}</Badge>
}
type RowProps = { row: ApprovalRow; showSubmitter?: boolean }
function displayName({ row, showSubmitter }: RowProps) {
  if (showSubmitter) return row.initiatorName || "—"
  return row.anchorName || row.initiatorName || "—"
}
function Reviewer({ row, showSubmitter }: RowProps) {
  const { t } = useTranslation()
  const inbox = "reviewRefId" in row
  return (
    <TableCell className="col-start-1 row-start-2 min-w-0 pl-4 whitespace-normal wrap-anywhere @3xl:pl-2">
      <ItemContent>
        {displayName({ row, showSubmitter })}
        <ItemDescription className="text-xs">
          {inbox ? row.stageName : row.currentStageName || row.finalOutcome}
        </ItemDescription>
        {!showSubmitter && row.isOnBehalf && row.initiatorName && (
          <ItemDescription className="text-xs">
            {t("review.by")} {row.initiatorName}
          </ItemDescription>
        )}
        {inbox && row.delegatedFromName && (
          <ItemDescription className="text-xs">
            {t("review.delegated")} {row.delegatedFromName}
          </ItemDescription>
        )}
      </ItemContent>
    </TableCell>
  )
}
export function ApprovalRowContent({
  row,
  onOpen,
  showSubmitter,
}: RowProps & { onOpen: () => void }) {
  const { t } = useTranslation()
  const overdue = "reviewRefId" in row && !("reviewStatus" in row) && row.isOverdue
  return (
    <TableRow className="relative grid grid-cols-[minmax(0,1fr)_40%] py-1 @3xl:table-row">
      <TableCell className="min-w-0 py-3 pl-4 whitespace-normal">
        <ItemContent>
          <Button
            variant="link"
            className="static h-auto justify-start p-0 text-left whitespace-normal wrap-anywhere after:absolute after:inset-0"
            onClick={onOpen}
          >
            {row.title || row.documentNo}
          </Button>
          <ItemDescription className="text-xs wrap-anywhere">
            {[row.title && row.documentNo, row.source, row.documentType]
              .filter(Boolean)
              .join(" · ")}
          </ItemDescription>
        </ItemContent>
      </TableCell>
      <Reviewer row={row} showSubmitter={showSubmitter} />
      <TableCell className="col-start-2 row-start-1 min-w-0 pr-4 @3xl:pr-2">
        <ItemActions className="flex-col items-end gap-1 @3xl:items-start">
          <DocumentStatus status={row.status} />
          {overdue && <Badge variant="destructive">{t("review.overdue")}</Badge>}
        </ItemActions>
      </TableCell>
      <RowTime row={row} />
    </TableRow>
  )
}
function RowTime({ row }: { row: ApprovalRow }) {
  const { t } = useTranslation()
  if ("reviewStatus" in row) {
    return (
      <TableCell className="col-start-2 row-start-2 min-w-0 pr-4 text-right whitespace-normal wrap-anywhere">
        <ItemContent className="items-end">
          <Badge variant="outline" className="max-w-full whitespace-normal">
            {row.decision?.trim() || t("review.Reviewed")}
          </Badge>
          <ItemDescription className="text-xs">
            <span className="sr-only">{t("review.reviewedOn")} </span>
            {date(row.reviewedAtUtc)}
          </ItemDescription>
        </ItemContent>
      </TableCell>
    )
  }
  const inbox = "reviewRefId" in row
  return (
    <TableCell className="col-start-2 row-start-2 min-w-0 pr-4 text-right text-xs whitespace-normal text-muted-foreground">
      <ItemContent>
        {inbox ? (
          <>
            <span>{t(row.dueAtUtc ? "review.due" : "review.assigned")}</span>
            <span className={row.isOverdue ? "font-medium text-destructive" : undefined}>
              {date(row.dueAtUtc ?? row.assignedAtUtc)}
            </span>
          </>
        ) : (
          <>
            <span>{date(row.submittedAtUtc)}</span>
            <span className="truncate">
              {row.pendingReviewerNames.join(", ") || t("review.attempt") + " " + row.attemptNo}
            </span>
          </>
        )}
      </ItemContent>
    </TableCell>
  )
}
