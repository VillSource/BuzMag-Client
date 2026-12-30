import { useTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import { useNavigate } from "@tanstack/react-router"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { OrgResponsivePanel } from "@/components/organization/shared/org-responsive-panel"
import { TransactionDetailBody } from "@/components/people/transactions/transaction-detail-body"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import {
  usePeopleTransactionDetailQuery,
  usePeopleTransactionMutations,
} from "@/hooks/use-people-transactions"
import { normalizeNullableText } from "@/lib/people/people-api-parsers"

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
        title={tx?.summary ?? tPeople("people.conditional.workforceTransactionTitle")}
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
