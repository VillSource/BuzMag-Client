import * as React from "react"
import type { ExchangeRateDto } from "@/api/generated/types/ExchangeRateDto"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useExchangeRateMutations } from "@/hooks/use-master-data-currencies"

interface RateFormState {
  baseCurrency: string | null
  targetCurrency: string | null
  rateType: string | null
  rate: string
  unitMultiplier: string
  effectiveDate: string
  expiryDate: string
  source: string
}

function getInitialRateState(editing: ExchangeRateDto | null): RateFormState {
  if (!editing) {
    return {
      baseCurrency: null,
      targetCurrency: null,
      rateType: "SPOT",
      rate: "",
      unitMultiplier: "1",
      effectiveDate: new Date().toISOString().slice(0, 10),
      expiryDate: "",
      source: "",
    }
  }
  return {
    baseCurrency: editing.baseCurrencyCode,
    targetCurrency: editing.targetCurrencyCode,
    rateType: editing.rateType,
    rate: String(editing.rate),
    unitMultiplier: String(editing.unitMultiplier),
    effectiveDate: editing.effectiveDate,
    expiryDate: editing.expiryDate ?? "",
    source: editing.source ?? "",
  }
}

function isValidRateForm(form: RateFormState, isEditing: boolean): boolean {
  const rateNum = Number(form.rate)
  if (!Number.isFinite(rateNum) || rateNum <= 0) {
    return false
  }
  if (isEditing) {
    return true
  }
  return (
    Boolean(form.baseCurrency) &&
    Boolean(form.targetCurrency) &&
    form.baseCurrency !== form.targetCurrency &&
    Boolean(form.effectiveDate)
  )
}

function ExchangeRateFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: RateFormState
  isEditing: boolean
  patch: (next: Partial<RateFormState>) => void
}>) {
  return (
    <>
      <div className="space-y-1.5">
        <Label>Base Currency *</Label>
        <MasterDataLookupSelect lookupKey="currencies" value={form.baseCurrency} onChange={(v) => patch({ baseCurrency: v })} disabled={isEditing} placeholder="Select base…" title="Select Base Currency" />
      </div>
      <div className="space-y-1.5">
        <Label>Target Currency *</Label>
        <MasterDataLookupSelect lookupKey="currencies" value={form.targetCurrency} onChange={(v) => patch({ targetCurrency: v })} disabled={isEditing} placeholder="Select target…" title="Select Target Currency" />
      </div>
      <div className="space-y-1.5">
        <Label>Rate Type *</Label>
        <MasterDataEnumSelect enumKey="exchangeRateTypes" value={form.rateType} onChange={(v) => patch({ rateType: v })} disabled={isEditing} placeholder="Select rate type…" title="Select Rate Type" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fx-rate">Rate *</Label>
        <Input id="fx-rate" type="number" step="any" value={form.rate} onChange={(e) => patch({ rate: e.target.value })} placeholder="e.g. 35.25" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fx-multiplier">Unit Multiplier</Label>
        <Input id="fx-multiplier" type="number" min="1" value={form.unitMultiplier} onChange={(e) => patch({ unitMultiplier: e.target.value })} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fx-effective">Effective Date *</Label>
        <Input id="fx-effective" type="date" value={form.effectiveDate} disabled={isEditing} onChange={(e) => patch({ effectiveDate: e.target.value })} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fx-expiry">Expiry Date</Label>
        <Input id="fx-expiry" type="date" value={form.expiryDate} onChange={(e) => patch({ expiryDate: e.target.value })} />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="fx-source">Source</Label>
        <Input id="fx-source" value={form.source} onChange={(e) => patch({ source: e.target.value })} placeholder="e.g. BOT, ECB" />
      </div>
    </>
  )
}

function ExchangeRateFormBody({
  editing,
  onClose,
  onPendingChange,
}: Readonly<{
  editing: ExchangeRateDto | null
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}>) {
  const { create, update } = useExchangeRateMutations()
  const isPending = create.isPending || update.isPending
  const [form, setForm] = React.useState<RateFormState>(() =>
    getInitialRateState(editing)
  )

  React.useEffect(() => {
    onPendingChange(isPending)
  }, [isPending, onPendingChange])

  const patch = (next: Partial<RateFormState>) =>
    setForm((prev) => ({ ...prev, ...next }))

  const isEditing = Boolean(editing)

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!isValidRateForm(form, isEditing) || isPending) {
      return
    }
    const common = {
      rate: Number(form.rate),
      unitMultiplier: Number(form.unitMultiplier) || 1,
      expiryDate: form.expiryDate || null,
      source: form.source.trim() || null,
    }
    if (editing) {
      update.mutate({ path: { refId: editing.refId }, body: common }, { onSuccess: onClose })
      return
    }
    create.mutate(
      {
        body: {
          baseCurrencyCode: form.baseCurrency ?? "",
          targetCurrencyCode: form.targetCurrency ?? "",
          rateType: form.rateType ?? "SPOT",
          effectiveDate: form.effectiveDate,
          ...common,
          isActive: true,
        },
      },
      { onSuccess: onClose }
    )
  }

  return (
    <form id="exchange-rate-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <ExchangeRateFields form={form} isEditing={isEditing} patch={patch} />
    </form>
  )
}

export function ExchangeRateFormModal({
  open,
  editing,
  onOpenChange,
}: Readonly<{
  open: boolean
  editing: ExchangeRateDto | null
  onOpenChange: (open: boolean) => void
}>) {
  const [isPending, setIsPending] = React.useState(false)

  return (
    <AdminResponsiveModal
      open={open}
      onOpenChange={(next) => {
        if (!isPending) {
          onOpenChange(next)
        }
      }}
      title={
        editing
          ? `Edit Rate ${editing.baseCurrencyCode}/${editing.targetCurrencyCode}`
          : "Create Exchange Rate"
      }
      description="Configure dated currency conversion rates."
      desktopMaxWidthClass="sm:max-w-lg"
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="exchange-rate-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing ? "Save Changes" : "Create Rate"}
          </Button>
        </>
      }
    >
      {open && (
        <ExchangeRateFormBody
          key={editing?.refId ?? "new"}
          editing={editing}
          onClose={() => onOpenChange(false)}
          onPendingChange={setIsPending}
        />
      )}
    </AdminResponsiveModal>
  )
}
