import * as React from "react"
import type { TransferWorkerPrimaryPositionCommand } from "@/api/generated/types/TransferWorkerPrimaryPositionCommand"
import { OrgLookupSelect } from "@/components/organization/shared/org-lookup-select"
import { OrgResponsiveModal } from "@/components/organization/shared/org-responsive-modal"
import { PeopleDatePicker } from "@/components/people/shared/people-date-picker"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useOrgPositionLookupOptions } from "@/hooks/use-org-lookups"
import { usePeopleTaxBranchOptions } from "@/hooks/use-people-lookups"
import {
  fromDateInputValue,
  normalizeNullableText,
  todayDateInputValue,
  toSafeNumber,
} from "@/lib/people/people-api-parsers"

export function WorkerTransferPrimaryModal({
  open,
  workRelationshipRefId,
  legalEntityRefId,
  isPending,
  onOpenChange,
  onTransfer,
}: Readonly<{
  open: boolean
  workRelationshipRefId: string
  legalEntityRefId: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onTransfer: (body: TransferWorkerPrimaryPositionCommand) => Promise<unknown>
}>) {
  if (!open) {
    return null
  }
  return (
    <TransferPrimaryInner
      workRelationshipRefId={workRelationshipRefId}
      legalEntityRefId={legalEntityRefId}
      isPending={isPending}
      onOpenChange={onOpenChange}
      onTransfer={onTransfer}
    />
  )
}

function TransferPrimaryInner({
  workRelationshipRefId,
  legalEntityRefId,
  isPending,
  onOpenChange,
  onTransfer,
}: Readonly<{
  workRelationshipRefId: string
  legalEntityRefId: string
  isPending: boolean
  onOpenChange: (open: boolean) => void
  onTransfer: (body: TransferWorkerPrimaryPositionCommand) => Promise<unknown>
}>) {
  const posOpts = useOrgPositionLookupOptions(legalEntityRefId)
  const branchOpts = usePeopleTaxBranchOptions(legalEntityRefId)
  const [newPosId, setNewPosId] = React.useState("")
  const [effDate, setEffDate] = React.useState(todayDateInputValue)
  const [fte, setFte] = React.useState("100")
  const [branchRefId, setBranchRefId] = React.useState("")
  const [isPromotion, setIsPromotion] = React.useState(false)
  const [reason, setReason] = React.useState("")

  const canSubmit = Boolean(newPosId && effDate)

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault()
    const effUtc = fromDateInputValue(effDate)
    if (!canSubmit || !effUtc || isPending) {
      return
    }
    try {
      await onTransfer({
        workRelationshipRefId,
        newPositionRefId: newPosId,
        effectiveDateUtc: effUtc,
        isPromotion,
        ftePercentage: toSafeNumber(fte, 100),
        workLocationTaxBranchRefId: normalizeNullableText(branchRefId),
        reason: normalizeNullableText(reason),
      })
      onOpenChange(false)
    } catch {
      // Handled by toast.
    }
  }

  return (
    <OrgResponsiveModal
      open
      onOpenChange={(n) => !isPending && onOpenChange(n)}
      title="Transfer / promote primary position"
      description="Atomically closes current primary seat and opens the new primary seat."
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="transfer-primary-form" disabled={!canSubmit || isPending}>
            {isPending && <Spinner className="size-3.5" />}
            Transfer primary seat
          </Button>
        </>
      }
    >
      <form id="transfer-primary-form" onSubmit={(e) => void handleSubmit(e)} className="flex flex-col gap-3">
        <div className="flex flex-col gap-1.5">
          <Label>New primary position *</Label>
          <OrgLookupSelect value={newPosId} onValueChange={setNewPosId} options={posOpts.options} placeholder="Select target position..." />
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5"><Label>Effective date *</Label><PeopleDatePicker value={effDate} onChange={setEffDate} clearable={false} /></div>
          <div className="flex flex-col gap-1.5"><Label>FTE %</Label><Input type="number" min={1} max={100} value={fte} onChange={(e) => setFte(e.target.value)} /></div>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Work location tax branch</Label>
          <OrgLookupSelect value={branchRefId} onValueChange={setBranchRefId} options={branchOpts.options} placeholder="Default branch" emptyOptionValue="" emptyOptionLabel="Default branch" />
        </div>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={isPromotion} onCheckedChange={(c) => setIsPromotion(Boolean(c))} />
          Record as promotion
        </label>
        <div className="flex flex-col gap-1.5"><Label>Reason</Label><Input value={reason} onChange={(e) => setReason(e.target.value)} /></div>
      </form>
    </OrgResponsiveModal>
  )
}
