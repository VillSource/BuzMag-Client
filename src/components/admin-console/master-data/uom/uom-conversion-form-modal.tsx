import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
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

function getInitialConversionState(editing: UomConversionDto | null): ConversionFormState {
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>
            {_adminOrgT("adminConsole.text.k647138b32a", { defaultValue: "From UoM *" })}
          </Label>
          <MasterDataLookupSelect
            lookupKey="unitsOfMeasure"
            value={form.fromUom}
            onChange={(v) => patch({ fromUom: v })}
            disabled={isEditing}
            placeholder={_adminOrgT("adminConsole.text.k0de6d1eb24", {
              defaultValue: "Select source…",
            })}
            title={_adminOrgT("adminConsole.text.kfd6a3ccfc3", { defaultValue: "Select From UoM" })}
          />
        </div>
        <div className="space-y-1.5">
          <Label>{_adminOrgT("adminConsole.text.kf45cee5916", { defaultValue: "To UoM *" })}</Label>
          <MasterDataLookupSelect
            lookupKey="unitsOfMeasure"
            value={form.toUom}
            onChange={(v) => patch({ toUom: v })}
            disabled={isEditing}
            placeholder={_adminOrgT("adminConsole.text.ka2c419e375", {
              defaultValue: "Select target…",
            })}
            title={_adminOrgT("adminConsole.text.ke1a650e7f2", { defaultValue: "Select To UoM" })}
          />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="conv-factor">
          {_adminOrgT("adminConsole.text.k24a99dcdc9", { defaultValue: "Conversion Factor *" })}
        </Label>
        <Input
          id="conv-factor"
          type="number"
          step="any"
          value={form.factor}
          onChange={(e) => patch({ factor: e.target.value })}
          placeholder={_adminOrgT("adminUi.masterData.uom.conversions.form.factorPlaceholder")}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="conv-desc">
          {_adminOrgT("adminConsole.text.k55f8ebc805", { defaultValue: "Description" })}
        </Label>
        <Input
          id="conv-desc"
          value={form.description}
          onChange={(e) => patch({ description: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k9873e592bf", {
            defaultValue: "Optional note",
          })}
        />
      </div>
      <label className="flex items-center gap-2 text-sm">
        <Checkbox
          checked={form.allowInverse}
          onCheckedChange={(v) => patch({ allowInverse: Boolean(v) })}
        />
        {_adminOrgT("adminConsole.text.ka6b45a5d25", { defaultValue: "Allow Inverse Conversion" })}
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

  const patch = (next: Partial<ConversionFormState>) => setForm((prev) => ({ ...prev, ...next }))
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
          ? _adminOrgT("adminUi.masterData.uom.conversions.form.editTitle", {
              from: editing.fromUomCode,
              to: editing.toUomCode,
            })
          : _adminOrgT("adminUi.masterData.uom.conversions.form.createTitle")
      }
      description={_adminOrgT("adminConsole.text.k30cf4e0136", {
        defaultValue: "Define multiplicative conversion factors between units of measure.",
      })}
      desktopMaxWidthClass="sm:max-w-md"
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
          <Button type="submit" form="uom-conversion-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing
              ? _adminOrgT("adminConsole.text.kfa2984b367", { defaultValue: "Save Changes" })
              : _adminOrgT("adminConsole.text.k886b833bbd", { defaultValue: "Create Conversion" })}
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
