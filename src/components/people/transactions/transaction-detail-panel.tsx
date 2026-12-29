import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { BriefcaseIcon, UserIcon, XCircleIcon } from "lucide-react"
import type { WorkforceTransactionDetailDto } from "@/api/generated/types/WorkforceTransactionDetailDto"
import { OrgDetailRow, OrgErrorState } from "@/components/organization/shared/org-list-primitives"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { TransactionStateBadge } from "@/components/people/shared/people-primitives"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Skeleton } from "@/components/ui/skeleton"
import { Spinner } from "@/components/ui/spinner"
import {
  usePeopleTransactionDetailQuery,
  usePeopleTransactionMutations,
} from "@/hooks/use-people-transactions"
import {
  formatPeopleDateTime,
  formatSnapshotJson,
  isScheduledTransactionState,
  normalizeNullableText,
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
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-3.5 w-28" />
          <Skeleton className="h-40 w-full rounded-lg" />
        </div>
      </div>
    </div>
  )
}

function TransactionDetailBody({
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
  const { t: tPeople } = useTranslation()

  if (isLoading) {
    return <TransactionDetailSkeleton />
  }
  if (isError || !tx) {
    return (
      <OrgErrorState
        title={tPeople("people.text_1870a3c2db")}
        description={tPeople("people.text_c0369f6df1")}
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
            {tPeople("people.text_f43ab2df80")}
          </Button>
          {tx.workRelationshipRefId && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => onOpenWorker(tx.workRelationshipRefId!)}
            >
              <BriefcaseIcon />
              {tPeople("people.text_be13195aac")}
            </Button>
          )}
          {canCancel && (
            <Button size="sm" variant="destructive" onClick={onRequestCancel}>
              <XCircleIcon />
              {tPeople("people.text_81d287f2ba")}
            </Button>
          )}
        </div>

        <div className="divide-y rounded-lg border px-3">
          <OrgDetailRow
            label={tPeople("people.text_fece43d15e")}
            value={<Badge variant="outline">{tx.actionType}</Badge>}
          />
          <OrgDetailRow
            label={tPeople("people.text_4f8f781b18")}
            value={<TransactionStateBadge state={tx.lifecycleState} />}
          />
          <OrgDetailRow
            label={tPeople("people.text_7c4c16d05b")}
            value={formatPeopleDateTime(tx.effectiveDateUtc)}
          />
          <OrgDetailRow
            label={tPeople("people.text_8b9e69803f")}
            value={formatPeopleDateTime(tx.recordedOnUtc)}
          />
          <OrgDetailRow label={tPeople("people.text_ecd58e752b")} value={tx.sourceChannel} />
          <OrgDetailRow
            label={tPeople("people.text_e1e25124a9")}
            value={tx.sourceDocumentRef || "—"}
          />
          <OrgDetailRow label={tPeople("people.text_1949253467")} value={tx.reasonCode || "—"} />
          <OrgDetailRow label={tPeople("people.text_70440046a3")} value={tx.notes || "—"} />
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {tPeople("people.text_e60aa978c7")}
            </span>
            <pre className="max-h-64 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed">
              {formatSnapshotJson(tx.beforeSnapshotJson)}
            </pre>
          </div>
          <div className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold tracking-wider text-muted-foreground uppercase">
              {tPeople("people.text_1f15eff181")}
            </span>
            <pre className="max-h-64 overflow-auto rounded-lg border bg-muted/40 p-3 font-mono text-[11px] leading-relaxed">
              {formatSnapshotJson(tx.afterSnapshotJson)}
            </pre>
          </div>
        </div>
      </div>
    </ScrollArea>
  )
}

export function TransactionDetailPanel({
  transactionRefId,
  onClose,
}: Readonly<{
  transactionRefId: string | null
  onClose: () => void
}>) {
  const { t: tPeople } = useTranslation()

  const navigate = useNavigate()
  const query = usePeopleTransactionDetailQuery(transactionRefId)
  const mutations = usePeopleTransactionMutations()
  const [cancelOpen, setCancelOpen] = React.useState(false)
  const [reason, setReason] = React.useState("")
  const tx = query.data

  const handleCancelScheduled = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!tx || mutations.isCancelling) {
      return
    }
    try {
      await mutations.cancelScheduledTransaction(tx.referenceId, {
        reason: normalizeNullableText(reason),
      })
      setCancelOpen(false)
      setReason("")
    } catch {
      // Handled by toast.
    }
  }

  return (
    <>
      <OrgResponsivePanel
        open={Boolean(transactionRefId)}
        onOpenChange={(open) => !open && onClose()}
        title={tx?.summary ?? "Workforce Transaction"}
        description={tx ? `${tx.actionType} · ${tx.sourceChannel}` : undefined}
        desktopMaxWidthClass="sm:max-w-2xl"
      >
        <TransactionDetailBody
          tx={tx}
          isLoading={query.isLoading}
          isError={query.isError}
          onRetry={() => void query.refetch()}
          onOpenPerson={(id) => {
            onClose()
            void navigate({ to: "/people/persons/$refId", params: { refId: id } })
          }}
          onOpenWorker={(id) => {
            onClose()
            void navigate({ to: "/people/workers/$refId", params: { refId: id } })
          }}
          onRequestCancel={() => setCancelOpen(true)}
        />
      </OrgResponsivePanel>

      <OrgResponsiveModal
        open={cancelOpen}
        onOpenChange={(n) => !mutations.isCancelling && setCancelOpen(n)}
        title={tPeople("people.text_7098dcaf7b")}
        description={tPeople("people.text_faa43054e3")}
        footer={
          <>
            <Button
              type="button"
              variant="outline"
              disabled={mutations.isCancelling}
              onClick={() => setCancelOpen(false)}
            >
              {tPeople("people.text_01d8681862")}
            </Button>
            <Button
              type="submit"
              form="cancel-tx-form"
              variant="destructive"
              disabled={mutations.isCancelling}
            >
              {mutations.isCancelling && <Spinner className="size-3.5" />}
              {tPeople("people.text_c5e946412d")}
            </Button>
          </>
        }
      >
        <form
          id="cancel-tx-form"
          onSubmit={(e) => void handleCancelScheduled(e)}
          className="flex flex-col gap-3"
        >
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="cancel-tx-reason">{tPeople("people.text_e212c93cd5")}</Label>
            <Input
              id="cancel-tx-reason"
              placeholder={tPeople("people.text_d09508e00b")}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </div>
        </form>
      </OrgResponsiveModal>
    </>
  )
}
