import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export interface LegalEntityFormState {
  code: string
  countryCode: string
  legalName: string
  intlName: string
  taxId: string
  baseCurrency: string
  regNumber: string
  fiscalYearStartMonth: string
  timeZoneId: string
  tradeName: string
  hoBranchCode: string
  hoName: string
  hoIntlName: string
  hoRawAddress: string
}

type FieldChange = <K extends keyof LegalEntityFormState>(
  key: K,
  value: LegalEntityFormState[K]
) => void

function LegalEntityHqFields({
  form,
  onChange,
}: Readonly<{
  form: LegalEntityFormState
  onChange: FieldChange
}>) {
  return (
    <div className="flex flex-col gap-3 rounded-lg border p-3">
      <span className="text-xs font-medium text-muted-foreground">
        Optional Head Office &amp; Branding
      </span>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Trade name</FieldLabel>
          <Input value={form.tradeName} placeholder="Doing business as" onChange={(e) => onChange("tradeName", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>HQ branch code</FieldLabel>
          <Input value={form.hoBranchCode} placeholder="00000" onChange={(e) => onChange("hoBranchCode", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>HQ branch name</FieldLabel>
          <Input value={form.hoName} placeholder="Head Office" onChange={(e) => onChange("hoName", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>HQ international name</FieldLabel>
          <Input value={form.hoIntlName} placeholder="Head Office" onChange={(e) => onChange("hoIntlName", e.target.value)} />
        </Field>
      </div>
      <Field>
        <FieldLabel>HQ address</FieldLabel>
        <Input value={form.hoRawAddress} placeholder="Full street address" onChange={(e) => onChange("hoRawAddress", e.target.value)} />
      </Field>
    </div>
  )
}

export function LegalEntityFormFields({
  form,
  isEdit,
  onChange,
}: Readonly<{
  form: LegalEntityFormState
  isEdit: boolean
  onChange: FieldChange
}>) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Code *</FieldLabel>
          <Input value={form.code} placeholder="e.g. ACME-TH" onChange={(e) => onChange("code", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Country code *</FieldLabel>
          <Input value={form.countryCode} disabled={isEdit} placeholder="e.g. TH" onChange={(e) => onChange("countryCode", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Legal name *</FieldLabel>
          <Input value={form.legalName} placeholder="Local legal name" onChange={(e) => onChange("legalName", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>International name *</FieldLabel>
          <Input value={form.intlName} placeholder="International name" onChange={(e) => onChange("intlName", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Field>
          <FieldLabel>Tax ID *</FieldLabel>
          <Input value={form.taxId} onChange={(e) => onChange("taxId", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Base currency *</FieldLabel>
          <Input value={form.baseCurrency} placeholder="THB" onChange={(e) => onChange("baseCurrency", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Reg. number</FieldLabel>
          <Input value={form.regNumber} placeholder="Optional" onChange={(e) => onChange("regNumber", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Fiscal year start month</FieldLabel>
          <Input type="number" min={1} max={12} value={form.fiscalYearStartMonth} onChange={(e) => onChange("fiscalYearStartMonth", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Time zone</FieldLabel>
          <Input value={form.timeZoneId} placeholder="Asia/Bangkok" onChange={(e) => onChange("timeZoneId", e.target.value)} />
        </Field>
      </div>
      {!isEdit && <LegalEntityHqFields form={form} onChange={onChange} />}
    </>
  )
}
