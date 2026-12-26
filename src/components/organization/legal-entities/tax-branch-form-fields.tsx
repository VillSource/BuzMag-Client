import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"

export interface BranchFormState {
  branchCode: string
  name: string
  intlName: string
  taxSubId: string
  registeredDate: string
  rawAddress: string
  district: string
  province: string
  postalCode: string
  country: string
}

type BranchFieldChange = <K extends keyof BranchFormState>(
  key: K,
  val: BranchFormState[K]
) => void

export function TaxBranchFields({
  form,
  isEdit,
  onChange,
}: Readonly<{
  form: BranchFormState
  isEdit: boolean
  onChange: BranchFieldChange
}>) {
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Branch code *</FieldLabel>
          <Input value={form.branchCode} disabled={isEdit} placeholder="e.g. 00001" onChange={(e) => onChange("branchCode", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Tax sub-ID</FieldLabel>
          <Input value={form.taxSubId} placeholder="Optional" onChange={(e) => onChange("taxSubId", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Branch name *</FieldLabel>
          <Input value={form.name} onChange={(e) => onChange("name", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>International name *</FieldLabel>
          <Input value={form.intlName} onChange={(e) => onChange("intlName", e.target.value)} />
        </Field>
      </div>
      <Field>
        <FieldLabel>Registered date</FieldLabel>
        <Input type="date" value={form.registeredDate} onChange={(e) => onChange("registeredDate", e.target.value)} />
      </Field>
      <Field>
        <FieldLabel>Address</FieldLabel>
        <Textarea rows={2} value={form.rawAddress} onChange={(e) => onChange("rawAddress", e.target.value)} />
      </Field>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>District</FieldLabel>
          <Input value={form.district} onChange={(e) => onChange("district", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Province / State</FieldLabel>
          <Input value={form.province} onChange={(e) => onChange("province", e.target.value)} />
        </Field>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Field>
          <FieldLabel>Postal code</FieldLabel>
          <Input value={form.postalCode} onChange={(e) => onChange("postalCode", e.target.value)} />
        </Field>
        <Field>
          <FieldLabel>Country</FieldLabel>
          <Input value={form.country} onChange={(e) => onChange("country", e.target.value)} />
        </Field>
      </div>
    </>
  )
}
