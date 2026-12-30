import { useTranslation as useAdminOrgTranslation } from "react-i18next"
import "@/lib/i18n"
import type { NumberSequenceRuleDto } from "@/api/generated/types/NumberSequenceRuleDto"
import { SequencePolicyFields } from "@/components/admin-console/master-data/sequences/sequence-rule-policy-fields"
import { MasterDataLookupSelect } from "@/components/shared/master-data-select"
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
  const { t: _adminOrgT } = useAdminOrgTranslation()
  return (
    <>
      <div className="space-y-1.5">
        <Label htmlFor="seq-code">
          {_adminOrgT("adminConsole.text.kdf6c14a757", { defaultValue: "Rule Code *" })}
        </Label>
        <Input
          id="seq-code"
          value={form.code}
          disabled={isEditing}
          onChange={(e) => patch({ code: e.target.value })}
          placeholder={_adminOrgT("adminUi.masterData.sequences.form.codePlaceholder")}
        />
      </div>
      <div className="space-y-1.5">
        <Label>
          {_adminOrgT("adminConsole.text.kc63ea0db32", { defaultValue: "Document Type *" })}
        </Label>
        <MasterDataLookupSelect
          lookupKey="documentTypes"
          value={form.documentTypeCode}
          onChange={(v) => patch({ documentTypeCode: v })}
          disabled={isEditing}
          placeholder={_adminOrgT("adminConsole.text.ka288bdb645", {
            defaultValue: "Select document type…",
          })}
          title={_adminOrgT("adminConsole.text.kcff5246887", {
            defaultValue: "Select Document Type",
          })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-name">
          {_adminOrgT("adminConsole.text.kd145bb8309", { defaultValue: "Name *" })}
        </Label>
        <Input
          id="seq-name"
          value={form.name}
          onChange={(e) => patch({ name: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k4d9006516e", { defaultValue: "Local name" })}
        />
      </div>
      <div className="space-y-1.5">
        <Label htmlFor="seq-intl">
          {_adminOrgT("adminConsole.text.ke9fa8e3e7f", { defaultValue: "International Name *" })}
        </Label>
        <Input
          id="seq-intl"
          value={form.internationalName}
          onChange={(e) => patch({ internationalName: e.target.value })}
          placeholder={_adminOrgT("adminConsole.text.k6b26e75edd", {
            defaultValue: "English name",
          })}
        />
      </div>
      <div className="space-y-1.5 sm:col-span-2">
        <Label htmlFor="seq-tpl">
          {_adminOrgT("adminConsole.text.k879053fecd", { defaultValue: "Format Template *" })}
        </Label>
        <Input
          id="seq-tpl"
          value={form.formatTemplate}
          onChange={(e) => patch({ formatTemplate: e.target.value })}
          placeholder={_adminOrgT("adminUi.masterData.sequences.form.templatePlaceholder")}
          className="font-mono"
        />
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
