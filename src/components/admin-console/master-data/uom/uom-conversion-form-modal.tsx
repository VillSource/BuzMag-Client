import * as React from "react"
import type { UomConversionDto } from "@/api/generated/types/UomConversionDto"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { MasterDataLookupSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useUomConversionMutations } from "@/hooks/use-master-data-uom"

interface ConversionFormState {
  fromUom: string | null
  toUom: string | null
  factor: string
  allowInverse: boolean
  description: string
}

function getInitialConversionState(
  editing: UomConversionDto | null
): ConversionFormState {
  if (!editing) {
    return {
      fromUom: null,
      toUom: null,
      factor: "",
      allowInverse: true,
      description: "",
    }
  }
  return {
    fromUom: editing.fromUomCode,
    toUom: editing.toUomCode,
    factor: String(editing.factor),
    allowInverse: editing.allowInverse,
    description: editing.description ?? "",
  }
}

function isValidConversion(form: ConversionFormState, isEditing: boolean): boolean {
  const factorNum = Number(form.factor)
  if (!Number.isFinite(factorNum) || factorNum <= 0) {
    return false
  }
  if (isEditing) {
    return true
  }
  return Boolean(form.fromUom) && Boolean(form.toUom) && form.fromUom !== form.toUom
}

function UomConversionFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: ConversionFormState
  isEditing: boolean
  patch: (next: Partial<ConversionFormState>) => void
}>) {
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>From UoM *</Label>
          <MasterDataLookupSelect
            lookupKey="unitsOfMeasure"
            value={form.fromUom}
            onChange={(v) => patch({ fromUom: v })}
            disabled={isEditing}
            placeholder="Select source…"
            title="Select From UoM"
          />
        </div>
        <div className="space-y-1.5">
          <Label>To UoM *</Label>
          <MasterDataLookupSelect
            lookupKey="unitsOfMeasure"
            value={form.toUom}
            onChange={(v) => patch({ toUom: v })}
            disabled={isEditing}
            placeholder="Select target…"
            title="Select To UoM"
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="conv-factor">Conversion Factor *</Label>
        <Input id="conv-factor" type="number" step="any" value={form.factor} onChange={(e) => patch({ factor: e.target.value })} placeholder="e.g. 1000 (1 KG = 1000 G)" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="conv-desc">Description</Label>
        <Input id="conv-desc" value={form.description} onChange={(e) => patch({ description: e.target.value })} placeholder="Optional note" />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox checked={form.allowInverse} onCheckedChange={(v) => patch({ allowInverse: Boolean(v) })} />
        Allow Inverse Conversion
      </label>
    </>
  )
}

function UomConversionFormBody({
  editing,
  onClose,
  onPendingChange,
}: Readonly<{
  editing: UomConversionDto | null
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}>) {
  const { create, update } = useUomConversionMutations()
  const isPending = create.isPending || update.isPending
  const [form, setForm] = React.useState<ConversionFormState>(() =>
    getInitialConversionState(editing)
  )

  React.useEffect(() => {
    onPendingChange(isPending)
  }, [isPending, onPendingChange])

  const patch = (next: Partial<ConversionFormState>) =>
    setForm((prev) => ({ ...prev, ...next }))
  const isEditing = Boolean(editing)

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!isValidConversion(form, isEditing) || isPending) {
      return
    }
    const common = {
      factor: Number(form.factor),
      allowInverse: form.allowInverse,
      description: form.description.trim() || null,
    }
    if (editing) {
      update.mutate({ path: { refId: editing.refId }, body: common }, { onSuccess: onClose })
      return
    }
    create.mutate(
      {
        body: {
          fromUomCode: form.fromUom ?? "",
          toUomCode: form.toUom ?? "",
          ...common,
          isActive: true,
        },
      },
      { onSuccess: onClose }
    )
  }

  return (
    <form id="uom-conversion-form" onSubmit={handleSubmit} className="space-y-4">
      <UomConversionFields form={form} isEditing={isEditing} patch={patch} />
    </form>
  )
}

export function UomConversionFormModal({
  open,
  editing,
  onOpenChange,
}: Readonly<{
  open: boolean
  editing: UomConversionDto | null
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
          ? `Edit Conversion ${editing.fromUomCode} → ${editing.toUomCode}`
          : "Create UoM Conversion"
      }
      description="Define multiplicative conversion factors between units of measure."
      desktopMaxWidthClass="sm:max-w-md"
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="uom-conversion-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing ? "Save Changes" : "Create Conversion"}
          </Button>
        </>
      }
    >
      {open && (
        <UomConversionFormBody
          key={editing?.refId ?? "new"}
          editing={editing}
          onClose={() => onOpenChange(false)}
          onPendingChange={setIsPending}
        />
      )}
    </AdminResponsiveModal>
  )
}
