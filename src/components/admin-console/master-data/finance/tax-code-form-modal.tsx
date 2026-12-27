import * as React from "react"
import type { TaxCodeDto } from "@/api/generated/types/TaxCodeDto"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { MasterDataEnumSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useTaxCodeMutations } from "@/hooks/use-master-data-finance"

interface TaxCodeFormState {
  code: string
  name: string
  internationalName: string
  taxType: string | null
  rate: string
  roundingMode: string | null
  isInclusive: boolean
  isRecoverable: boolean
  salesGl: string
  purchaseGl: string
}

function getInitialTaxState(editing: TaxCodeDto | null): TaxCodeFormState {
  if (!editing) {
    return {
      code: "",
      name: "",
      internationalName: "",
      taxType: "VAT",
      rate: "7",
      roundingMode: "HALF_UP",
      isInclusive: false,
      isRecoverable: true,
      salesGl: "",
      purchaseGl: "",
    }
  }
  return {
    code: editing.code,
    name: editing.name,
    internationalName: editing.internationalName,
    taxType: editing.taxType,
    rate: String(editing.rate),
    roundingMode: editing.roundingMode,
    isInclusive: editing.isInclusive,
    isRecoverable: editing.isRecoverable,
    salesGl: editing.salesGlAccountCode ?? "",
    purchaseGl: editing.purchaseGlAccountCode ?? "",
  }
}

function isValidTaxForm(form: TaxCodeFormState, isEditing: boolean): boolean {
  const rateNum = Number(form.rate)
  const hasCore =
    Boolean(form.name.trim()) &&
    Boolean(form.internationalName.trim()) &&
    Boolean(form.taxType)
  const hasKey = isEditing || Boolean(form.code.trim())
  return hasCore && hasKey && Number.isFinite(rateNum) && rateNum >= 0
}

function TaxCodeFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: TaxCodeFormState
  isEditing: boolean
  patch: (next: Partial<TaxCodeFormState>) => void
}>) {
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="tax-code">Code *</Label>
        <Input id="tax-code" value={form.code} disabled={isEditing} onChange={(e) => patch({ code: e.target.value })} placeholder="e.g. VAT7" />
      </div>
      <div className="space-y-1.5">
        <Label>Tax Type *</Label>
        <MasterDataEnumSelect enumKey="taxTypes" value={form.taxType} onChange={(v) => patch({ taxType: v })} placeholder="Select tax type…" title="Select Tax Type" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-name">Name *</Label>
        <Input id="tax-name" value={form.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Local name" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-intl">International Name *</Label>
        <Input id="tax-intl" value={form.internationalName} onChange={(e) => patch({ internationalName: e.target.value })} placeholder="English name" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-rate">Rate (%) *</Label>
        <Input id="tax-rate" type="number" step="any" min="0" value={form.rate} onChange={(e) => patch({ rate: e.target.value })} />
      </div>
      <div className="space-y-1.5">
        <Label>Rounding Mode</Label>
        <MasterDataEnumSelect enumKey="roundingModes" value={form.roundingMode} onChange={(v) => patch({ roundingMode: v })} placeholder="Rounding mode…" title="Select Rounding Mode" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-sales-gl">Sales GL Account</Label>
        <Input id="tax-sales-gl" value={form.salesGl} onChange={(e) => patch({ salesGl: e.target.value })} placeholder="Optional GL code" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="tax-purchase-gl">Purchase GL Account</Label>
        <Input id="tax-purchase-gl" value={form.purchaseGl} onChange={(e) => patch({ purchaseGl: e.target.value })} placeholder="Optional GL code" />
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={form.isInclusive} onCheckedChange={(v) => patch({ isInclusive: Boolean(v) })} />
          Tax Inclusive
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={form.isRecoverable} onCheckedChange={(v) => patch({ isRecoverable: Boolean(v) })} />
          Recoverable
        </label>
      </div>
    </>
  )
}

function TaxCodeFormBody({
  editing,
  onClose,
  onPendingChange,
}: Readonly<{
  editing: TaxCodeDto | null
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}>) {
  const { create, update } = useTaxCodeMutations()
  const isPending = create.isPending || update.isPending
  const [form, setForm] = React.useState<TaxCodeFormState>(() => getInitialTaxState(editing))

  React.useEffect(() => {
    onPendingChange(isPending)
  }, [isPending, onPendingChange])

  const patch = (next: Partial<TaxCodeFormState>) => setForm((prev) => ({ ...prev, ...next }))
  const isEditing = Boolean(editing)

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!isValidTaxForm(form, isEditing) || isPending) {
      return
    }
    const common = {
      name: form.name.trim(),
      internationalName: form.internationalName.trim(),
      taxType: form.taxType ?? "VAT",
      rate: Number(form.rate),
      isInclusive: form.isInclusive,
      isRecoverable: form.isRecoverable,
      roundingMode: form.roundingMode ?? "HALF_UP",
      salesGlAccountCode: form.salesGl.trim() || null,
      purchaseGlAccountCode: form.purchaseGl.trim() || null,
    }
    if (editing) {
      update.mutate({ path: { code: editing.code }, body: common }, { onSuccess: onClose })
      return
    }
    create.mutate({ body: { code: form.code.trim(), ...common, isActive: true } }, { onSuccess: onClose })
  }

  return (
    <form id="tax-code-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <TaxCodeFields form={form} isEditing={isEditing} patch={patch} />
    </form>
  )
}

export function TaxCodeFormModal({
  open,
  editing,
  onOpenChange,
}: Readonly<{
  open: boolean
  editing: TaxCodeDto | null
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
      title={editing ? `Edit Tax Code ${editing.code}` : "Create Tax Code"}
      description="Configure VAT, GST, WHT, SBT, or exempt tax codes."
      desktopMaxWidthClass="sm:max-w-lg"
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="tax-code-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing ? "Save Changes" : "Create Tax Code"}
          </Button>
        </>
      }
    >
      {open && (
        <TaxCodeFormBody
          key={editing?.code ?? "new"}
          editing={editing}
          onClose={() => onOpenChange(false)}
          onPendingChange={setIsPending}
        />
      )}
    </AdminResponsiveModal>
  )
}
