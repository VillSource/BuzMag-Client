import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { UnitOfMeasureDto } from "@/api/generated/types/UnitOfMeasureDto"
import {
  UomFields,
  type UomFormState,
} from "@/components/admin-console/master-data/uom/uom-form-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useUnitOfMeasureMutations } from "@/hooks/use-master-data-uom"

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
    create.mutate(
      { body: { code: form.code.trim(), ...common, isActive: true } },
      { onSuccess: onClose }
    )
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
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
          ? _adminOrgT("adminUi.masterData.uom.form.editTitle", { code: editing.code })
          : _adminOrgT("adminUi.masterData.uom.form.createTitle")
      }
      description={_adminOrgT("adminConsole.text.kf975ddfcfd", {
        defaultValue: "Define measurement units across dimensions like count, weight, or length.",
      })}
      desktopMaxWidthClass="sm:max-w-lg"
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            disabled={isPending}
            onClick={() => onOpenChange(false)}
          >
            {_adminOrgT("adminConsole.text.k77dfd2135f", { defaultValue: "Cancel" })}
          </Button>
          <Button type="submit" form="uom-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing
              ? _adminOrgT("adminConsole.text.kfa2984b367", { defaultValue: "Save Changes" })
              : _adminOrgT("adminConsole.text.k07ce244030", { defaultValue: "Create UoM" })}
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
