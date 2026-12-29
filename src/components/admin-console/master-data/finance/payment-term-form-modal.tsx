import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import * as React from "react"
import type { PaymentTermDto } from "@/api/generated/types/PaymentTermDto"
import { AdminResponsiveModal } from "@/components/admin-console/shared/admin-responsive-modal"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Spinner } from "@/components/ui/spinner"
import { usePaymentTermMutations } from "@/hooks/use-master-data-finance"

interface PaymentTermFormState {
  code: string
  name: string
  internationalName: string
  netDays: string
  discountPercent: string
  discountDays: string
  endOfMonth: boolean
  isCashOnDelivery: boolean
}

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

function PaymentTermFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: PaymentTermFormState
  isEditing: boolean
  patch: (next: Partial<PaymentTermFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="term-code">
          {_adminOrgT("adminConsole.text.k35c173445b", { defaultValue: "Code *" })}
        </Label>
        <Input
          id="term-code"
          value={form.code}
          disabled={isEditing}
          onChange={(e) => patch({ code: e.target.value })}
          placeholder="e.g. NET30"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="term-net">
          {_adminOrgT("adminConsole.text.k047ab9a491", { defaultValue: "Net Days" })}
        </Label>
        <Input
          id="term-net"
          type="number"
          min="0"
          value={form.netDays}
          onChange={(e) => patch({ netDays: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="term-name">
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </Label>
        <Input
          id="term-name"
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k4d9006516e", { defaultValue: "Local name" })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="term-intl">
          {_adminOrgT("adminConsole.text.ke9fa8e3e7f", { defaultValue: "International Name *" })}
        </Label>
        <Input
          id="term-intl"
          value={form.internationalName}
          onChange={(e) => patch({ internationalName: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k6b26e75edd", {
            defaultValue: "English name",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="term-disc-pct">
          {_adminOrgT("adminConsole.text.ke1093f91b5", { defaultValue: "Early Discount (%)" })}
        </Label>
        <Input
          id="term-disc-pct"
          type="number"
          step="any"
          min="0"
          value={form.discountPercent}
          onChange={(e) => patch({ discountPercent: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="term-disc-days">
          {_adminOrgT("adminConsole.text.k5136b4bf2b", { defaultValue: "Discount Days" })}
        </Label>
        <Input
          id="term-disc-days"
          type="number"
          min="0"
          value={form.discountDays}
          onChange={(e) => patch({ discountDays: e.target.value })}
        />
      </div>
      <div className="flex items-center gap-4 sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.endOfMonth}
            onCheckedChange={(v) => patch({ endOfMonth: Boolean(v) })}
          />
          {_adminOrgT("adminConsole.text.kdc8ded660e", { defaultValue: "End of Month" })}
        </label>
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.isCashOnDelivery}
            onCheckedChange={(v) => patch({ isCashOnDelivery: Boolean(v) })}
          />
          {_adminOrgT("adminConsole.text.ka39ad4bfbb", { defaultValue: "Cash on Delivery (COD)" })}
        </label>
      </div>
    </>
  )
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
      title={editing ? `Edit Payment Term ${editing.code}` : "Create Payment Term"}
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
