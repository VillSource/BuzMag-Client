import type { NumberSequenceRuleDto } from "@/api/generated/types/NumberSequenceRuleDto"
import {
  MasterDataEnumSelect,
  MasterDataLookupSelect,
} from "@/components/shared/master-data-select"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"

export interface SequenceRuleFormState {
  code: string
  name: string
  internationalName: string
  documentTypeCode: string | null
  formatTemplate: string
  resetPolicy: string | null
  overflowPolicy: string | null
  prefix: string
  suffix: string
  scopeCode: string
  startNumber: string
  paddingLength: string
  timeZoneId: string
  isDefault: boolean
}

// oxlint-disable-next-line react/only-export-components
export function getInitialRuleState(editing: NumberSequenceRuleDto | null): SequenceRuleFormState {
  if (!editing) {
    return {
      code: "",
      name: "",
      internationalName: "",
      documentTypeCode: null,
      formatTemplate: "{PREFIX}{YYYY}{MM}-{SEQ}",
      resetPolicy: "YEARLY",
      overflowPolicy: "EXPAND",
      prefix: "",
      suffix: "",
      scopeCode: "",
      startNumber: "1",
      paddingLength: "4",
      timeZoneId: "Asia/Bangkok",
      isDefault: false,
    }
  }
  return {
    code: editing.code,
    name: editing.name,
    internationalName: editing.internationalName,
    documentTypeCode: editing.documentTypeCode,
    formatTemplate: editing.formatTemplate,
    resetPolicy: editing.resetPolicy,
    overflowPolicy: editing.overflowPolicy,
    prefix: editing.prefix ?? "",
    suffix: editing.suffix ?? "",
    scopeCode: editing.scopeCode ?? "",
    startNumber: String(editing.startNumber),
    paddingLength: String(editing.paddingLength),
    timeZoneId: editing.timeZoneId,
    isDefault: editing.isDefaultForDocumentType,
  }
}

// oxlint-disable-next-line react/only-export-components
export function isValidRuleForm(form: SequenceRuleFormState, isEditing: boolean): boolean {
  const hasCore =
    Boolean(form.name.trim()) &&
    Boolean(form.internationalName.trim()) &&
    Boolean(form.formatTemplate.trim()) &&
    Boolean(form.resetPolicy)
  const hasKey = isEditing || (Boolean(form.code.trim()) && Boolean(form.documentTypeCode))
  return hasCore && hasKey
}

function SequenceIdentityFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: SequenceRuleFormState
  isEditing: boolean
  patch: (next: Partial<SequenceRuleFormState>) => void
}>) {
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="seq-code">Rule Code *</Label>
        <Input
          id="seq-code"
          value={form.code}
          disabled={isEditing}
          onChange={(e) => patch({ code: e.target.value })}
          placeholder="e.g. INV-DEFAULT"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Document Type *</Label>
        <MasterDataLookupSelect
          lookupKey="documentTypes"
          value={form.documentTypeCode}
          onChange={(v) => patch({ documentTypeCode: v })}
          disabled={isEditing}
          placeholder="Select document type…"
          title="Select Document Type"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-name">Name *</Label>
        <Input
          id="seq-name"
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder="Local name"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-intl">International Name *</Label>
        <Input
          id="seq-intl"
          value={form.internationalName}
          onChange={(e) => patch({ internationalName: e.target.value })}
          placeholder="English name"
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="seq-tpl">Format Template *</Label>
        <Input
          id="seq-tpl"
          value={form.formatTemplate}
          onChange={(e) => patch({ formatTemplate: e.target.value })}
          placeholder="{PREFIX}{YYYY}{MM}-{SEQ}"
          className="font-mono"
        />
      </div>
    </>
  )
}

function SequencePolicyFields({
  form,
  patch,
}: Readonly<{
  form: SequenceRuleFormState
  patch: (next: Partial<SequenceRuleFormState>) => void
}>) {
  return (
    <>
      <div className="space-y-1.5">
        <Label>Reset Policy *</Label>
        <MasterDataEnumSelect
          enumKey="sequenceResetPolicies"
          value={form.resetPolicy}
          onChange={(v) => patch({ resetPolicy: v })}
          placeholder="Select reset policy…"
          title="Select Reset Policy"
        />
      </div>
      <div className="space-y-1.5">
        <Label>Overflow Policy</Label>
        <MasterDataEnumSelect
          enumKey="sequenceOverflowPolicies"
          value={form.overflowPolicy}
          onChange={(v) => patch({ overflowPolicy: v })}
          placeholder="Select overflow policy…"
          title="Select Overflow Policy"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-prefix">Prefix</Label>
        <Input
          id="seq-prefix"
          value={form.prefix}
          onChange={(e) => patch({ prefix: e.target.value })}
          placeholder="e.g. INV-"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-suffix">Suffix</Label>
        <Input
          id="seq-suffix"
          value={form.suffix}
          onChange={(e) => patch({ suffix: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-start">Start Number</Label>
        <Input
          id="seq-start"
          type="number"
          min="1"
          value={form.startNumber}
          onChange={(e) => patch({ startNumber: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-pad">Padding Length</Label>
        <Input
          id="seq-pad"
          type="number"
          min="1"
          max="12"
          value={form.paddingLength}
          onChange={(e) => patch({ paddingLength: e.target.value })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-scope">Scope Code</Label>
        <Input
          id="seq-scope"
          value={form.scopeCode}
          onChange={(e) => patch({ scopeCode: e.target.value })}
          placeholder="Optional scope"
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-tz">Time Zone</Label>
        <Input
          id="seq-tz"
          value={form.timeZoneId}
          onChange={(e) => patch({ timeZoneId: e.target.value })}
        />
      </div>
      <div className="sm:col-span-2">
        <label className="flex items-center gap-2 text-sm">
          <Checkbox
            checked={form.isDefault}
            onCheckedChange={(v) => patch({ isDefault: Boolean(v) })}
          />
          Default rule for this document type
        </label>
      </div>
    </>
  )
}

export function SequenceRuleFields({
  form,
  isEditing,
  patch,
}: Readonly<{
  form: SequenceRuleFormState
  isEditing: boolean
  patch: (next: Partial<SequenceRuleFormState>) => void
}>) {
  return (
    <>
      <SequenceIdentityFields form={form} isEditing={isEditing} patch={patch} />
      <SequencePolicyFields form={form} patch={patch} />
    </>
  )
}
