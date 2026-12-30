import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { PaymentTermDto } from "@/api/generated/types/PaymentTermDto"
import {
  PaymentTermFields,
  type PaymentTermFormState,
} from "@/components/admin-console/master-data/finance/payment-term-form-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { usePaymentTermMutations } from "@/hooks/use-master-data-finance"

function getInitialTermState(editing: PaymentTermDto | null): PaymentTermFormState {
  if (!editing) {
    return {
      code: "",
      name: "",
      internationalName: "",
      netDays: "30",
      discountPercent: "0",
      discountDays: "0",
      endOfMonth: false,
      isCashOnDelivery: false,
    }
  }
  return {
    code: editing.code,
    name: editing.name,
    internationalName: editing.internationalName,
    netDays: String(editing.netDays),
    discountPercent: String(editing.discountPercent),
    discountDays: String(editing.discountDays),
    endOfMonth: editing.endOfMonth,
    isCashOnDelivery: editing.isCashOnDelivery,
  }
}

function PaymentTermFormBody({
  editing,
  onClose,
  onPendingChange,
}: Readonly<{
  editing: PaymentTermDto | null
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}>) {
  const { create, update } = usePaymentTermMutations()
  const isPending = create.isPending || update.isPending
  const [form, setForm] = React.useState<PaymentTermFormState>(() => getInitialTermState(editing))

  React.useEffect(() => {
    onPendingChange(isPending)
  }, [isPending, onPendingChange])

  const patch = (next: Partial<PaymentTermFormState>) => setForm((prev) => ({ ...prev, ...next }))
  const isEditing = Boolean(editing)

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    if (
      !form.name.trim() ||
      !form.internationalName.trim() ||
      (!isEditing && !form.code.trim()) ||
      isPending
    ) {
      return
    }
    const common = {
      name: form.name.trim(),
      internationalName: form.internationalName.trim(),
      netDays: Number(form.netDays) || 0,
      discountPercent: Number(form.discountPercent) || 0,
      discountDays: Number(form.discountDays) || 0,
      endOfMonth: form.endOfMonth,
      isCashOnDelivery: form.isCashOnDelivery,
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
      id="payment-term-form"
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <PaymentTermFields form={form} isEditing={isEditing} patch={patch} />
    </form>
  )
}

export function PaymentTermFormModal({
  open,
  editing,
  onOpenChange,
}: Readonly<{
  open: boolean
  editing: PaymentTermDto | null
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
          ? _adminOrgT("adminUi.masterData.finance.paymentTerms.form.editTitle", {
              code: editing.code,
            })
          : _adminOrgT("adminUi.masterData.finance.paymentTerms.form.createTitle")
      }
      description={_adminOrgT("adminConsole.text.kfeabf11afd", {
        defaultValue: "Configure credit days, early-payment discounts, and COD flags.",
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
          <Button type="submit" form="payment-term-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing
              ? _adminOrgT("adminConsole.text.kfa2984b367", { defaultValue: "Save Changes" })
              : _adminOrgT("adminConsole.text.k0ce48ea225", { defaultValue: "Create Term" })}
          </Button>
        </>
      }
    >
      {open && (
        <PaymentTermFormBody
          key={editing?.code ?? "new"}
          editing={editing}
          onClose={() => onOpenChange(false)}
          onPendingChange={setIsPending}
        />
      )}
    </AdminResponsiveModal>
  )
}
