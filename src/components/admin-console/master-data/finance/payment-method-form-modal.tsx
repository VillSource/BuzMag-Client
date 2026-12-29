import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { PaymentMethodDto } from "@/api/generated/types/PaymentMethodDto"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { MasterDataEnumSelect } from "@/components/shared/master-data-select"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { usePaymentMethodMutations } from "@/hooks/use-master-data-finance"

interface PaymentMethodFormState {
  code: string
  name: string
  internationalName: string
  category: string | null
  surchargePercent: string
  requiresBankAccount: boolean
  requiresReferenceNumber: boolean
  requiresChequeDate: boolean
}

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

function PaymentMethodFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: PaymentMethodFormState
  isEditing: boolean
  patch: (next: Partial<PaymentMethodFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="pm-code">
          {_adminOrgT("adminConsole.text.k35c173445b", { defaultValue: "Code *" })}
        </Label>
        <Input
          id="pm-code"
          value={form.code}
          disabled={isEditing}
          onChange={(e) => patch({ code: e.target.value })}
          placeholder="e.g. BANK_TRANSFER"
        />
      </div>
      <div className="space-y-1.5">
        <Label>{_adminOrgT("adminConsole.text.kb1e976a02e", { defaultValue: "Category *" })}</Label>
        <MasterDataEnumSelect
          enumKey="paymentMethodCategories"
          value={form.category}
          onChange={(v) => patch({ category: v })}
          placeholder={_adminOrgT("adminConsole.text.kf6dfaef391", {
            defaultValue: "Select category…",
          })}
          title={_adminOrgT("adminConsole.text.k4d18568c50", { defaultValue: "Select Category" })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pm-name">
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </Label>
        <Input
          id="pm-name"
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k4d9006516e", { defaultValue: "Local name" })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pm-intl">
          {_adminOrgT("adminConsole.text.ke9fa8e3e7f", { defaultValue: "International Name *" })}
        </Label>
        <Input
          id="pm-intl"
          value={form.internationalName}
          onChange={(e) => patch({ internationalName: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k6b26e75edd", {
            defaultValue: "English name",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="pm-surcharge">
          {_adminOrgT("adminConsole.text.k59a548aa2a", { defaultValue: "Surcharge (%)" })}
        </Label>
        <Input
          id="pm-surcharge"
          type="number"
          step="any"
          min="0"
          value={form.surchargePercent}
          onChange={(e) => patch({ surchargePercent: e.target.value })}
        />
      </div>
      <div className="flex flex-col gap-2 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.requiresBankAccount}
            onCheckedChange={(v) => patch({ requiresBankAccount: Boolean(v) })}
          />
          {_adminOrgT("adminConsole.text.kff246faea5", { defaultValue: "Requires Bank Account" })}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.requiresReferenceNumber}
            onCheckedChange={(v) => patch({ requiresReferenceNumber: Boolean(v) })}
          />
          {_adminOrgT("adminConsole.text.k511a837895", {
            defaultValue: "Requires Reference Number",
          })}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.requiresChequeDate}
            onCheckedChange={(v) => patch({ requiresChequeDate: Boolean(v) })}
          />
          {_adminOrgT("adminConsole.text.k0e5e8ec664", { defaultValue: "Requires Cheque Date" })}
        </label>
      </div>
    </>
  )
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
      title={editing ? `Edit Payment Method ${editing.code}` : "Create Payment Method"}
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
