import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import { BriefcaseIcon, UserIcon, XCircleIcon } from "lucide-react"
import type { WorkforceTransactionDetailDto } from "@/api/generated/types/WorkforceTransactionDetailDto"
import { OrgDetailRow, OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { TransactionStateBadge } from "@/components/people/shared/people-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import {
  formatPeopleDateTime,
  formatSnapshotJson,
  isScheduledTransactionState,
} from "@/lib/people/people-api-parsers"

function TransactionDetailSkeleton() {
  return (
    <div className="flex flex-col gap-4 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Skeleton className="h-8 w-28 rounded-md" />
        <Skeleton className="h-8 w-36 rounded-md" />
      </div>
      <div className="divide-y rounded-lg border px-3">
        {["r1", "r2", "r3", "r4", "r5", "r6"].map((key, idx) => (
          <div
            key={key}
            className="flex flex-col gap-1.5 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
          >
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className={idx % 2 === 0 ? "h-4 w-40" : "h-4 w-28"} />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        {["before", "after"].map((key) => (
          <div key={key} className="flex flex-col gap-1.5">
            <Skeleton className="h-3.5 w-28" />
            <Skeleton className="h-40 w-full rounded-lg" />
          </div>
        ))}
      </div>
    </div>
  )
}

function TransactionSnapshotGrid({ tx }: Readonly<{ tx: WorkforceTransactionDetailDto }>) {
  const { t } = useTranslation()
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {(
        [
          ["people.text_e60aa978c7", tx.beforeSnapshotJson],
          ["people.text_1f15eff181", tx.afterSnapshotJson],
        ] as const
      ).map(([label, snapshot]) => (
        <div key={label} className="flex flex-col gap-1.5">
          <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
            {t(label)}
          </span>
          <pre className="max-h-64 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed">
            {formatSnapshotJson(snapshot)}
          </pre>
        </div>
      ))}
    </div>
  )
}

export function TransactionDetailBody({
  tx,
  isLoading,
  isError,
  onRetry,
  onOpenPerson,
  onOpenWorker,
  onRequestCancel,
}: Readonly<{
  tx: WorkforceTransactionDetailDto | undefined
  isLoading: boolean
  isError: boolean
  onRetry: () => void
  onOpenPerson: (personRefId: string) => void
  onOpenWorker: (workRelationshipRefId: string) => void
  onRequestCancel: () => void
}>) {
  const { t } = useTranslation()
  if (isLoading) return <TransactionDetailSkeleton />
  if (isError || !tx) {
    return (
      <OrgErrorState
        title={t("people.text_1870a3c2db")}
        description={t("people.text_c0369f6df1")}
        onRetry={onRetry}
      />
    )
  }
  const canCancel = isScheduledTransactionState(tx.lifecycleState)
  return (
    <ScrollArea className="min-h-0 flex-1">
      <div className="flex flex-col gap-4 p-4">
        <div className="flex flex-wrap items-center gap-2">
          <Button size="sm" variant="outline" onClick={() => onOpenPerson(tx.personRefId)}>
            <UserIcon />
            {t("people.text_f43ab2df80")}
          </Button>
          {tx.workRelationshipRefId && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onOpenWorker(tx.workRelationshipRefId!)}
            >
              <BriefcaseIcon />
              {t("people.text_be13195aac")}
            </Button>
          )}
          {canCancel && (
            <Button size="sm" variant="destructive" onClick={onRequestCancel}>
              <XCircleIcon />
              {t("people.text_81d287f2ba")}
            </Button>
          )}
        </div>
        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow
            label={t("people.text_fece43d15e")}
            value={<Badge variant="outline">{tx.actionType}</Badge>}
          />
          <OrgDetailRow
            label={t("people.text_4f8f781b18")}
            value={<TransactionStateBadge state={tx.lifecycleState} />}
          />
          <OrgDetailRow
            label={t("people.text_7c4c16d05b")}
            value={formatPeopleDateTime(tx.effectiveDateUtc)}
          />
          <OrgDetailRow
            label={t("people.text_8b9e69803f")}
            value={formatPeopleDateTime(tx.recordedOnUtc)}
          />
          <OrgDetailRow label={t("people.text_ecd58e752b")} value={tx.sourceChannel} />
          <OrgDetailRow label={t("people.text_e1e25124a9")} value={tx.sourceDocumentRef || "—"} />
          <OrgDetailRow label={t("people.text_1949253467")} value={tx.reasonCode || "—"} />
          <OrgDetailRow label={t("people.text_70440046a3")} value={tx.notes || "—"} />
        </div>
        <TransactionSnapshotGrid tx={tx} />
      </div>
    </ScrollArea>
  )
}
