import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { PaymentMethodDto } from "@/api/generated/types/PaymentMethodDto"
import {
  PaymentMethodFields,
  type PaymentMethodFormState,
} from "@/components/admin-console/master-data/finance/payment-method-form-fields"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import { usePaymentMethodMutations } from "@/hooks/use-master-data-finance"

function getInitialMethodState(editing: PaymentMethodDto | null): PaymentMethodFormState {
  if (!editing) {
    return {
      code: "",
      name: "",
      internationalName: "",
      category: "BANK_TRANSFER",
      surchargePercent: "0",
      requiresBankAccount: false,
      requiresReferenceNumber: false,
      requiresChequeDate: false,
    }
  }
  return {
    code: editing.code,
    name: editing.name,
    internationalName: editing.internationalName,
    category: editing.category,
    surchargePercent: String(editing.surchargePercent),
    requiresBankAccount: editing.requiresBankAccount,
    requiresReferenceNumber: editing.requiresReferenceNumber,
    requiresChequeDate: editing.requiresChequeDate,
  }
}

function PaymentMethodFormBody({
  editing,
  onClose,
  onPendingChange,
}: Readonly<{
  editing: PaymentMethodDto | null
  onClose: () => void
  onPendingChange: (pending: boolean) => void
}>) {
  const { create, update } = usePaymentMethodMutations()
  const isPending = create.isPending || update.isPending
  const [form, setForm] = React.useState<PaymentMethodFormState>(() =>
    getInitialMethodState(editing)
  )

  React.useEffect(() => {
    onPendingChange(isPending)
  }, [isPending, onPendingChange])

  const patch = (next: Partial<PaymentMethodFormState>) => setForm((prev) => ({ ...prev, ...next }))
  const isEditing = Boolean(editing)

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault()
    const valid =
      Boolean(form.name.trim()) &&
      Boolean(form.internationalName.trim()) &&
      Boolean(form.category) &&
      (isEditing || Boolean(form.code.trim()))
    if (!valid || isPending) {
      return
    }
    const common = {
      name: form.name.trim(),
      internationalName: form.internationalName.trim(),
      category: form.category ?? "BANK_TRANSFER",
      surchargePercent: Number(form.surchargePercent) || 0,
      requiresBankAccount: form.requiresBankAccount,
      requiresReferenceNumber: form.requiresReferenceNumber,
      requiresChequeDate: form.requiresChequeDate,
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
      id="payment-method-form"
      onSubmit={handleSubmit}
      className="grid grid-cols-1 gap-4 sm:grid-cols-2"
    >
      <PaymentMethodFields form={form} isEditing={isEditing} patch={patch} />
    </form>
  )
}

export function PaymentMethodFormModal({
  open,
  editing,
  onOpenChange,
}: Readonly<{
  open: boolean
  editing: PaymentMethodDto | null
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
          ? _adminOrgT("adminUi.masterData.finance.paymentMethods.form.editTitle", {
              code: editing.code,
            })
          : _adminOrgT("adminUi.masterData.finance.paymentMethods.form.createTitle")
      }
      description={_adminOrgT("adminConsole.text.kc78684daa5", {
        defaultValue: "Configure settlement payment methods and validation requirements.",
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
          <Button type="submit" form="payment-method-form" disabled={isPending}>
            {isPending && <Spinner className="size-3.5" />}
            {editing
              ? _adminOrgT("adminConsole.text.kfa2984b367", { defaultValue: "Save Changes" })
              : _adminOrgT("adminConsole.text.k19ce81834a", { defaultValue: "Create Method" })}
          </Button>
        </>
      }
    >
      {open && (
        <PaymentMethodFormBody
          key={editing?.code ?? "new"}
          editing={editing}
          onClose={() => onOpenChange(false)}
          onPendingChange={setIsPending}
        />
      )}
    </AdminResponsiveModal>
  )
}
