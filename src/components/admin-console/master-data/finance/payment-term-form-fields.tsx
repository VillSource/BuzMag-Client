import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface PaymentTermFormState {
  code: string
  name: string
  internationalName: string
  netDays: string
  discountPercent: string
  discountDays: string
  endOfMonth: boolean
  isCashOnDelivery: boolean
}

interface PaymentTermFieldsProps {
  form: PaymentTermFormState
  isEditing: boolean
  patch: (next: Partial<PaymentTermFormState>) => void
}

function PaymentTermDiscountFields({
  form,
  patch,
}: Readonly<{
  form: PaymentTermFormState
  patch: (next: Partial<PaymentTermFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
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

export function PaymentTermFields({ form, isEditing, patch }: Readonly<PaymentTermFieldsProps>) {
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
          placeholder={_adminOrgT("adminUi.masterData.finance.paymentTerms.form.codePlaceholder")}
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
      <PaymentTermDiscountFields form={form} patch={patch} />
    </>
  )
}
