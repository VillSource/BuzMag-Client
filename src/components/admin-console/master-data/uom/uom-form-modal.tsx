import * as React from "react"
import type { UnitOfMeasureDto } from "@/api/generated/types/UnitOfMeasureDto"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { MasterDataEnumSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { useUnitOfMeasureMutations } from "@/hooks/use-master-data-uom"

interface UomFormState {
  code: string
  name: string
  internationalName: string
  symbol: string
  dimension: string | null
  decimalPlaces: string
  roundingMode: string | null
  isBaseUnit: boolean
}

function getInitialUomState(editing: UnitOfMeasureDto | null): UomFormState {
  if (!editing) {
    return {
      code: "",
      name: "",
      internationalName: "",
      symbol: "",
      dimension: "COUNT",
      decimalPlaces: "2",
      roundingMode: "HALF_UP",
      isBaseUnit: false,
    }
  }
  return {
    code: editing.code,
    name: editing.name,
    internationalName: editing.internationalName,
    symbol: editing.symbol,
    dimension: editing.dimension,
    decimalPlaces: String(editing.decimalPlaces),
    roundingMode: editing.roundingMode,
    isBaseUnit: editing.isBaseUnit,
  }
}

function isValidUomForm(form: UomFormState, isEditing: boolean): boolean {
  const hasCore =
    Boolean(form.name.trim()) &&
    Boolean(form.internationalName.trim()) &&
    Boolean(form.symbol.trim()) &&
    Boolean(form.dimension)
  return hasCore && (isEditing || Boolean(form.code.trim()))
}

function UomFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: UomFormState
  isEditing: boolean
  patch: (next: Partial<UomFormState>) => void
}>) {
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="uom-code">Code *</Label>
        <Input id="uom-code" value={form.code} disabled={isEditing} onChange={(e) => patch({ code: e.target.value })} placeholder="e.g. KG" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="uom-symbol">Symbol *</Label>
        <Input id="uom-symbol" value={form.symbol} onChange={(e) => patch({ symbol: e.target.value })} placeholder="e.g. kg" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="uom-name">Name *</Label>
        <Input id="uom-name" value={form.name} onChange={(e) => patch({ name: e.target.value })} placeholder="Local name" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="uom-intl">International Name *</Label>
        <Input id="uom-intl" value={form.internationalName} onChange={(e) => patch({ internationalName: e.target.value })} placeholder="English name" />
      </div>
      <div className="space-y-1.5">
        <Label>Dimension *</Label>
        <MasterDataEnumSelect enumKey="uomDimensions" value={form.dimension} onChange={(v) => patch({ dimension: v })} placeholder="Select dimension…" title="Select Dimension" />
      </div>
      <div className="space-y-1.5">
        <Label>Rounding Mode</Label>
        <MasterDataEnumSelect enumKey="roundingModes" value={form.roundingMode} onChange={(v) => patch({ roundingMode: v })} placeholder="Select rounding…" title="Select Rounding Mode" />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="uom-decimals">Decimal Places</Label>
        <Input id="uom-decimals" type="number" min="0" max="8" value={form.decimalPlaces} onChange={(e) => patch({ decimalPlaces: e.target.value })} />
      </div>
      <div className="flex items-end pb-2">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={form.isBaseUnit} onCheckedChange={(v) => patch({ isBaseUnit: Boolean(v) })} />
          Base Unit for Dimension
        </label>
      </div>
    </>
  )
}

function UomFormBody({
  editing,
  onClose,
  onPendingChange,
}: Readonly<{
  editing: UnitOfMeasureDto | null
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}>) {
  const { create, update } = useUnitOfMeasureMutations()
  const isPending = create.isPending || update.isPending
  const [form, setForm] = React.useState<UomFormState>(() => getInitialUomState(editing))

  React.useEffect(() => {
    onPendingChange(isPending)
  }, [isPending, onPendingChange])

  const patch = (next: Partial<UomFormState>) => setForm((prev) => ({ ...prev, ...next }))
  const isEditing = Boolean(editing)

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (!isValidUomForm(form, isEditing) || isPending) {
      return
    }
    const common = {
      name: form.name.trim(),
      internationalName: form.internationalName.trim(),
      symbol: form.symbol.trim(),
      dimension: form.dimension ?? "COUNT",
      decimalPlaces: Number(form.decimalPlaces) || 0,
      roundingMode: form.roundingMode ?? "HALF_UP",
      isBaseUnit: form.isBaseUnit,
    }
    if (editing) {
      update.mutate({ path: { code: editing.code }, body: common }, { onSuccess: onClose })
      return
    }
    create.mutate({ body: { code: form.code.trim(), ...common, isActive: true } }, { onSuccess: onClose })
  }

  return (
    <form id="uom-form" onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <UomFields form={form} isEditing={isEditing} patch={patch} />
    </form>
  )
}

export function UomFormModal({
  open,
  editing,
  onOpenChange,
}: Readonly<{
  open: boolean
  editing: UnitOfMeasureDto | null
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
      title={editing ? `Edit UoM ${editing.code}` : "Create Unit of Measure"}
      description="Define measurement units across dimensions like count, weight, or length."
      desktopMaxWidthClass="sm:max-w-lg"
      footer={
        <>
          <Button type="button" variant="outline" disabled={isPending} onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button type="submit" form="uom-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing ? "Save Changes" : "Create UoM"}
          </Button>
        </>
      }
    >
      {open && (
        <UomFormBody
          key={editing?.code ?? "new"}
          editing={editing}
          onClose={() => onOpenChange(false)}
          onPendingChange={setIsPending}
        />
      )}
    </AdminResponsiveModal>
  )
}
