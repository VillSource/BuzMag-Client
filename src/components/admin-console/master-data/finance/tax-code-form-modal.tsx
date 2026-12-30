import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { TaxCodeDto } from "@/api/generated/types/TaxCodeDto"
import {
  TaxCodeFields,
  type TaxCodeFormState,
} from "@/components/admin-console/master-data/finance/tax-code-form-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { useTaxCodeMutations } from "@/hooks/use-master-data-finance"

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
    Boolean(form.name.trim()) && Boolean(form.internationalName.trim()) && Boolean(form.taxType)
  const hasKey = isEditing || Boolean(form.code.trim())
  return hasCore && hasKey && Number.isFinite(rateNum) && rateNum >= 0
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
    create.mutate(
      { body: { code: form.code.trim(), ...common, isActive: true } },
      { onSuccess: onClose }
    )
  }

  return (
    <form
      id="tax-code-form"
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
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
          ? _adminOrgT("adminUi.masterData.finance.taxCodes.form.editTitle", {
              code: editing.code,
            })
          : _adminOrgT("adminConsole.text.k9d7f2a3950", { defaultValue: "Create Tax Code" })
      }
      description={_adminOrgT("adminConsole.text.kb8907ae842", {
        defaultValue: "Configure VAT, GST, WHT, SBT, or exempt tax codes.",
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
          <Button type="submit" form="tax-code-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing
              ? _adminOrgT("adminConsole.text.kfa2984b367", { defaultValue: "Save Changes" })
              : _adminOrgT("adminConsole.text.k9d7f2a3950", { defaultValue: "Create Tax Code" })}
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
