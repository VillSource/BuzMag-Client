import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import { MasterDataEnumSelect } from "@/components/shared/master-data-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface PaymentMethodFormState {
  code: string
  name: string
  internationalName: string
  category: string | null
  surchargePercent: string
  requiresBankAccount: boolean
  requiresReferenceNumber: boolean
  requiresChequeDate: boolean
}

interface PaymentMethodFieldsProps {
  form: PaymentMethodFormState
  isEditing: boolean
  patch: (next: Partial<PaymentMethodFormState>) => void
}

function PaymentMethodRequirementFlags({
  form,
  patch,
}: Readonly<{
  form: PaymentMethodFormState
  patch: (next: Partial<PaymentMethodFormState>) => void
}>) {
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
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
  )
}

export function PaymentMethodFields({
  form,
  isEditing,
  patch,
}: Readonly<PaymentMethodFieldsProps>) {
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
          placeholder={_adminOrgT("adminUi.masterData.finance.paymentMethods.form.codePlaceholder")}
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
      <PaymentMethodRequirementFlags form={form} patch={patch} />
    </>
  )
}
